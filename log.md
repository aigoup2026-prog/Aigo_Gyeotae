# log.md — Dev Log

> 날짜 역순. 한 항목 = 한 날. 결정은 adr.md로, 할 일은 todo.md로, 여기는 "무슨 일이 있었나".
> 형식:
> ```
> ## YYYY-MM-DD
> - 한 것:
> - 발견·문제:
> - 결정 (→ adr 번호):
> - 다음:
> ```

## 2026-11-03
- 한 것: 레포 클론(README·.gitignore만). BRD 확정(Claude Docs). 문서 세트 10종 작성.
- 발견·문제: 프로토타입은 `DEFAULT_MODE='demo'`. 재연결 검증이 `DEMO || (S.relink.code===c && 만료 전)`라 실사용에선 다른 폰에서 통과 불가. 무소식 알림은 시연 팝업 문구만. SOS 화면 전화 버튼은 가족·119(공단은 쉼 흐름). 안부 "말로 남기기"는 음성 인식(실사용), 녹음은 시연.
- 결정: ADR-001~010.
- 문서 검토(별도 세션): 고정 결정은 전 파일 일치. 고친 것 — RLS insert·재귀(my_room_ids), moods·sos primary 전용 정책 단독, invite-issue 추가와 코드 테이블 무정책, 설치 후 초대 코드 수동 입력(아이폰 저장소 분리), "오늘"은 KST 조회로, 주 간병인 SQL 복구 절차, 푸시 테스트는 1-5 후 재확인, 모니터링 매일. 설계도 123행의 SOS "공단 전화"는 설계도 쪽 오류(코드는 가족·119).
- Phase 1-1 완료: index.html(live 기본, `?demo` 원본 동일), manifest, sw.js(셸 캐시+푸시 핸들러), 아이콘 4종, 설치 안내 화면(OS별, 안드로이드 beforeinstallprompt 버튼, 세션 내 건너뛰기). 로컬 서버로 확인: 설치 화면→건너뛰기→온보딩, SW 등록 1, `?demo` 시연 가족 로드·오버레이 없음.
- Supabase 연동: 프로젝트 iopooykizpovoofzejbn(서울). 키는 `.env`·`js/config.js`(둘 다 gitignore). MCP 커넥터 계정은 이 프로젝트 권한이 없어 DB 비밀번호로 직접 접속(풀러 `aws-0-ap-northeast-2.pooler.supabase.com:5432`, 직접 호스트는 IPv6라 DNS 실패). 마이그레이션 2개 적용: 테이블 15, 정책 45, RLS 전부 ON, realtime 9테이블, pg_cron `sos-no-response`. 첫 시도는 도구 버그(기록 insert 실패→전체 롤백)로 빈 적용이었고 고쳐서 재적용.
- 막힘: 익명 로그인이 꺼져 있어 `signInAnonymously` 422 ("Anonymous sign-ins are disabled") — 대시보드에서 켜야 함. Edge Function 배포는 액세스 토큰(sbp_…) 필요.
- 보안 메모: 키가 채팅으로 전달됨 → 파일럿 전 service_role·DB 비밀번호 재발급 권장.
- 익명 로그인 ON 확인(사용자 저장 후). RLS 테스트에서 세 가지 발견·수정: (1) 직접 접속으로 만든 테이블에 anon/authenticated GRANT가 없어 전부 "permission denied" → 0003 grants (+ 코드 테이블 권한 회수, `members_insert_self`를 "내가 만든 방·primary"로 제한해 자가 입장 구멍 차단). (2) `insert … returning`은 SELECT 정책도 통과해야 해서 가족방 생성이 실패 → 0004 rooms_select에 `created_by = auth.uid()`. (3) 같은 이유로 members 자기 행 → 0005. 최종: A(primary) 생성·기분·할 일·SOS 모두 OK, 가짜 created_by 거부, B(타인) 0행·insert 거부·자가 입장 거부·update 0행, invites 접근 불가.
- 온보딩 연결: `js/db.js` 추가. 4단계(동의)→5단계 넘어갈 때 `ensureRoom()`으로 rooms+members(primary) 생성, 완료 시 `syncRoom()`. 실패 시 토스트 후 같은 단계 유지. `window.S` getter 추가(db.js 읽기용). 브라우저로 서버 행·로컬 캐시(memberId) 확인. 테스트 행은 삭제.
- Vercel: 사용자가 직접 연결(프로젝트 `gyeotae`, https://gyeotae-lake.vercel.app). 첫 배포(46e47ae)는 READY, 이후 푸시 배포 2건은 **BLOCKED**(troubleshoot-project-collaboration#team-configuration = 커밋 작성자가 Vercel에 연결된 GitHub 계정과 불일치). 커밋 이메일을 GitHub noreply(`342397979+aigoup2026-prog@users.noreply.github.com`)로 변경. 또 `js/config.js`가 gitignore라 배포본에 없어 서버 연결 불가 → anon 키는 공개값이므로 커밋으로 전환(676e659).
- Phase 1-3 완료: `js/db.js`에 스냅샷 로드(`apply`가 서버 행을 프로토타입 S 모양으로 재구성, 인덱스는 화면 전용), 실시간 구독, 쓰기(sendMood·addTask·deleteTask·setDone·askTask·takeTask). index.html 액션(pick·task·alarm-done·task-del·add-save·ask·claim·slot-done·reset-yes)에 서버 호출 추가, `liveStart()`로 부팅 시 서버 우선. 2세션 브라우저 테스트: A(주 간병인) 기분·할 일·부탁 → 서버, B(가족) 맡기·다녀왔어요 → A 화면 실시간 반영, B 세션으로 가족 화면 확인.
- Realtime 삽질 2건: (1) RLS 테이블의 UPDATE/DELETE 이벤트는 `replica identity full`이어야 room_id 필터·RLS를 통과 → 0006. (2) **한 채널에 postgres_changes 바인딩 여러 개를 묶으면 이벤트가 전혀 안 옴** → 테이블당 채널 1개. 또 `sb.realtime.setAuth(토큰)`을 구독 전에 직접 호출해야 함.
- "오늘" 규칙을 클라이언트 apply에도 적용: 오늘만 할 일은 KST 오늘 만든 것만, 날짜 지난 할 일은 ended 취급.
- Edge Function 배포: 사용자가 범위 지정 액세스 토큰 발급(60일) → `.env`. `npx supabase functions deploy --remote=<ref> --yes`(에이전트 모드는 `--yes` 필요), `secrets set APP_URL`. 첫 호출이 "Failed to send a request" → CORS 프리플라이트: 허용 헤더에 `x-client-info` 누락. 추가 후 재배포. 브라우저 검증 전부 통과(발급·가입·재사용 거부·역할 검사·없는 코드).
- 초대 흐름 앱 연결: `liveInvite(role, share, after)` 헬퍼가 `invite-issue` → 공유/복사(문구에 코드 포함). `?join=코드`는 `DB.setPendingJoin`으로 보관, 설치 안내에 코드 표시, 홈 앱(standalone) 부팅 시 보관 코드로 가입 화면. 첫 화면 "초대 코드가 있어요" → `vJoinCode` → 가입 화면. `jn-done`은 `invite-accept` 뒤에만 입장(역할은 서버가 정함) → `DB.start()`. 브라우저 검증: 링크 경로(가족), 코드 입력 경로(도우미) 모두 통과. 설치 안내와 뒤 화면이 겹쳐 보이는 문제 → 오버레이 중엔 body 미렌더.
- 결정: 설치 안내 "그냥 여기서 볼게요"는 일단 열어 둠(사용자). 브라우저 탭 가입 허용. 파일럿 중 재검토.
- Phase 1-4 도와주세요: `sosSend()`가 로컬 SOS 화면을 먼저 띄운 뒤 `DB.sosStart()`. 상태 sending/failed를 vSOS가 그림(실패 화면 = SOS 화면의 상태, 다시 보내기 버튼). `DB.sosAck`(조건부)·`DB.sosEnd`. apply()는 열린 sos를 기준으로 S.pick/S.sos/sosAck/sosAckBy/noResponse를 채우고, `sosHidden`(닫기)과 sending/failed 로컬 SOS는 보존. "직접 전화" 강조 = 서버 `no_response` OR 로컬 타이머(오프라인 보조). 2세션 검증 전부 통과, cron 실제 동작 확인(4분 전 행 → 1분 내 no_response=true, job_run_details succeeded).
- Phase 1-5 푸시: VAPID 생성(web-push). `js/push.js`(enable/sync), `vPushAsk` 화면, `DB.savePushSubscription`. Edge `send-push`는 트리거 전용이라 verify_jwt를 끄고 `x-push-secret`(Vault `push_hook_secret` = .env PUSH_HOOK_SECRET)으로만 연다. 0007 트리거 4개 + `notify_push()`(security definer, Vault 읽기, pg_net POST). 직접 호출 검증: 잘못된 비밀 403 / 중복 duplicate / 구독 없음 no_subscription / 실제 형식 P-256 키 + 잘못된 FCM 토큰 → failed:410 + dead_at. 즉 Deno에서 npm:web-push 암호화·전송이 동작.
- 막힘: Vault 쓰기(`vault.create_secret`)가 에이전트 안전장치(Secret-Store Writes)에 차단 → 사용자가 SQL Editor 또는 scratchpad의 `dbtool/vault.js`로 넣어야 트리거가 실제로 보냄. 브라우저 패널은 알림 권한 denied라 "꺼져 있어요" 분기만 확인.
- 1-4 보완: FAM에 phone·appLess, S.sosFirst를 서버 members에서 읽음(읽기만). 쓰기는 RLS(primary가 같은 방 구성원 행 update/insert) 추가가 필요 → 사용자 확인 대기.
- Vault 입력(사용자, 대시보드) 확인 후 E2E: 테스트 가족방에 members·moods·tasks(asked)·sos insert + sos ack update → `net._http_response` 200 ×4 → notification_log 4행(모두 no_subscription, 구독 없는 테스트 가족). 번호만 있는 가족(user_id null)은 설계대로 "새 구성원" 알림 안 감.
- Phase 1-7: `privacy.html`(9절, 동의서 초안과 같은 빈칸) 작성. 동의 문구 4곳을 사용자 승인 후 변경 — 모두 `DEMO?원문:새문구`로 감싸 ?demo 비교 기준 유지. 링크는 동의 버튼 안이 아니라 아래 별도 줄(버튼 안 링크는 탭 시 동의 토글과 겹침).
- 1-4 보완(사용자 승인): members 정책을 넓히지 않고 0008에 security definer 함수 3개(`my_primary_room` 기반, 주 간병인만, 고칠 수 있는 칸 phone·sos_first·app_less 추가로 제한). `fam-first`→`set_sos_first`, `fam-save`→바뀐 번호 `set_member_phone` + 새 가족 `add_app_less_member` 후 reload. 검증: 비회원 호출 거부, 번호 수정·앱 없는 가족 추가·먼저 전화 변경 서버 반영, `sosCallee()` 순서 반영. (테스트 중 `S.fe`를 직접 덮어쓴 호출은 실패 — 실제 입력 이벤트 경로는 정상.)
- 결정(사용자): Phase 2를 앞당기지 않고 **실기기 테스트 먼저**. `device-test.md`에 폰 두 대 테스트 순서와 결과표 작성.
- 다음: 실기기 테스트 결과 → 수정 → 그 뒤 Phase 2-1 당번. 글꼴 파일 동봉(다운로드 승인 필요).

## 2026-11-04
- 한 것: 재연결(2-8) 앞당겨 구현(사용자 요청 — 실기기 테스트 중 "오류" 뒤 재연결을 시도했는데 미구현이라 어떤 숫자도 통과 안 됨). Edge `relink` issue(구성원이면 발급, 10분·1회용)/verify(새 계정을 그 방 primary의 user_id로, 다른 방 구성원 행은 떼어냄). `relink-make`→issue, `relink-go`→verify→`DB.start()`.
- 검증(3세션): 가족 B가 발급 → 새 익명 C가 틀린 코드(거부) → 맞는 코드 → 엄마 홈(할 일·가족 복구), 서버 primary.user_id=C, 옛 A 행 없음, 코드 used, 재사용 404, 비회원 발급 403.
- 원래 "오류"의 정체(사용자 설명): 엄마 폰 앱 삭제 후 재연결 시도 → 재연결 화면에서는 숫자가 안 통과(당시 미구현), "초대 코드가 있어요"에 넣으니 통과 → 초대 코드를 쓴 것이라 엄마 폰이 **가족/도우미로** 가입됨. 숫자가 두 종류(초대·재연결)인데 입력 화면도 두 개라 생긴 혼동.
- 수정: `relink` 함수에 `peek`(숫자 종류 판별) 추가. "초대 코드가 있어요"는 재연결 숫자를 넣어도 알아서 재연결, 재연결 화면에 초대 코드를 넣으면 "이 숫자는 가족 초대 코드예요…" 안내. 재연결 성공 시 같은 방에 이 계정으로 잘못 들어간 가족·도우미 행은 삭제(뒷정리). 3세션으로 세 경우 검증.
- 남은 구멍: 잘못 가입한 폰에서 '처음부터 다시 시작'을 먼저 누르면 그 행이 user_id만 비워진 채 남아(번호만 있는 가족처럼 보임) 재연결 뒷정리가 못 지움. 가족·도우미의 다시 시작 = 행 삭제로 바꾸려면 members self-delete 정책(RLS) 필요 → 사용자 확인.

## 2026-11-05
- 사용자 승인 → 0009 `members_delete_self`(본인 행, primary 제외). `detachThisPhone()`: 가족·도우미는 delete, FK로 실패하면 user_id null로 폴백; 주 간병인은 user_id null.
- 검증 중 **숨은 버그 발견**: 주 간병인의 연결 끊기(update user_id=null)가 "new row violates row-level security policy"로 실패 — `members_update_self`에 with check가 없어 using이 그대로 적용돼 null이 거부됨. 즉 지금까지 '처음부터 다시 시작'은 로컬만 지워지고 서버 행은 그대로였음. 0010으로 `with check (user_id = auth.uid() or user_id is null)`. 재검증: 가족 self-delete OK, 가족이 primary 삭제 0행, primary가 자기 행 삭제 0행, primary 연결 끊기 OK.
- 교훈: update 정책은 with check를 명시한다. 로컬 상태를 먼저 바꾸고 서버 결과를 무시하는 핸들러(reset-yes)는 실패를 숨긴다 → 실패 시 토스트 추가.
- 사용자 테스트 데이터(가족방 4개) 사용자 요청으로 삭제. 앱 테이블 전부 0.
- 아이폰 화면 보고(사용자): 하단에 막대(가짜 홈 인디케이터 `nav::after`)가 보이고, 스크롤 중 하단 탭이 흔들림. 원인: 폰 폭에서 `body{overflow:auto}`+`.phone{height:100dvh}` → iOS 고무줄 스크롤·dvh 변화로 틀 전체가 움직임. 수정(실사용 터치 기기 전용 `body.live`): html/body 고정(position:fixed, overflow:hidden, overscroll-behavior:none), `.phone{height:100%}`, 안쪽 `.scroll/.ob-body`만 스크롤(overscroll contain), `nav::after` 제거, nav 아래 여백은 safe-area만큼. 모바일 에뮬레이션으로 확인(탭 바닥 812 고정, 막대 없음), ?demo 불변. 실기기 재확인 필요.
- 아이폰 2차 보고: 위 수정 뒤 하단 탭이 반쯤 잘림. 원인: iOS 사파리에서 position:fixed 요소의 100%는 주소창이 접힌(큰) 높이 기준이라 틀이 보이는 영역보다 커짐. 수정: fixed 제거, html/body/.phone을 height:100%(= 보이는 높이)로 두고 바깥 overflow:hidden+overscroll-behavior:none, 안쪽만 스크롤. nav 아래 여백은 사용자 요청대로 프로토타입 26px 그대로(막대만 숨김). 에뮬레이션으로 틀 바닥=화면 바닥 확인, ?demo 불변.  사용자 아이폰 실기기 확인: 잘 보임(11/5).
- 사용자 "다 되면 바로 다음 페이즈 진행" → Phase 2-1 이번 주 당번 착수(12/2 예정을 앞당김).
  - 데이터: `slots` 행 그대로(칸 추가 없음). dow는 WEEK 순서(0=월…6=일, tasks.dow와 같음). part는 프로토타입 t 값("오전/오후/종일/시간 미정").
  - "이번 주"의 뜻: 당번 날짜 = 만든 날(KST)부터 가장 가까운 그 요일. 조회 때 날짜 < 오늘이면 숨김(design "오늘은 조회로" 규칙). 스냅샷은 created_at 8일 이내만 읽는다.
  - 부탁(fromMom) 당번은 전처럼 tasks에서 파생(slots 행 없음). 두 목록을 합쳐 WEEK_FROM_TODAY 순으로 정렬.
  - 쓰기: addSlot(insert, 내가 할게요면 assignee=나) · takeSlot(rpc claim_slot, 담당자 null일 때만) · doneSlot(done_day=오늘). 실패하면 토스트 + reload로 되돌림. realtime에 slots 채널 추가.
  - 푸시: 0011 트리거 slots.done_day set → send-push 'slots.done' → 주 간병인 "다녀왔어요 / 지수가 “…” 다녀왔어요." (design 즉시 알림 표 그대로). send-push 재배포.
  - 검증(브라우저 2세션, localhost=엄마·127.0.0.1=가족): 당번 저장→양쪽 실시간, claim 동시 2회 [true,false], 엄마 쪽 뒤늦은 claim false, 오늘 당번 다녀왔어요 → 엄마 홈 "오늘 테스트지수가 다녀갔어요", 달력 토요일에 당번, notification_log slots.done(no_subscription), pg_net 200. 테스트 가족방은 id 지정으로 삭제.
  - 남김: 프로토타입 달력의 아빠→"영수 님" 하드코딩 치환은 원본 그대로 둠(화면 변경 금지). 실기기 확인 필요.
- Phase 2-2 달력: 날짜 있는 할 일(date)은 1-3부터 서버에 저장되어 달력에 떴고, 당번은 2-1로 올라왔다. 남은 틈은 "cron(2-3)이 지난 할 일을 ended=true로 바꾸면 스냅샷(ended=false만)에서 빠져 달력에서 사라진다"는 것 → loadSnapshot에서 ended=true이고 date가 있는 할 일을 두 달 전까지 따로 읽어 합친다(apply가 gone·ended로 표시, calEvents는 ended를 보여 준다). 화면 변경 없음. 쿼리 문법은 브라우저에서 확인(빈 방, 오류 없음).
- Phase 2-3 약 알림 cron + 날짜 바뀜 cron (0012). 사용자에게 "10분 뒤에 다시" 설명 후 "진행" → ADR-011(폰 안에서만).
  - `push_due_alarms()` 5분마다: 오늘 보이는 할 일(apply()와 같은 규칙: 날짜=오늘 / 매일 / 평일 / 매주 요일 / 본인 약 / '오늘만'은 만든 날) 중 alarm_at이 지난 지 15분 안이고 오늘 안 한 것 → notify_push('tasks.alarm', record{id,label,alarm_at,day}). send-push는 주 간병인에게 "약 드실 시간이에요 / “라벨” · 08:00", dedupe_key에 record.day를 넣어 하루 1회.
  - `roll_day()` KST 00:00: 날짜 지난 할 일·'오늘만'(반복 없음·날짜 없음·본인 약 아님)인데 만든 날이 지난 할 일 → ended=true. 1/1 rest_used=0. 당번·기분은 조회 규칙이라 손대지 않고, 기록은 지우지 않는다.
  - 검증(SQL 임시 가족방): 3분 지난 알림 1건 발송(no_subscription, pg_net 200), 40분 지난 알림 제외, 두 번째 실행은 duplicate로 로그 안 늘어남. roll_day: 지난 병원·어제 만든 오늘만 ended, 본인 약·매일 유지. 임시 가족방은 이름 지정으로 삭제.
  - 보완: 2-2로 끝난 할 일도 읽게 되면서 끝난 부탁이 당번 목록에 올라올 수 있어 apply()에서 gone인 할 일의 부탁은 제외.
  - 알려진 점: 앱이 열려 있고 알림을 허용한 폰은 앱 안 흉내 알림(태그 gyeote-task-i)과 서버 푸시(태그 alarm:id)가 둘 다 뜰 수 있다. 실기기에서 보고 정리.
- Phase 2-4 돌봄 카드 + 공유 링크 (사용자 "2-4 진행해줘").
  - 칸 추가 없이 모양만 맞춤: 프로토타입 카드는 약·일과·연락처가 [[a,b]] 쌍이고 약 메모(medNote)가 따로 있는데, 설계 칸은 routine text·메모 칸 없음 → meds jsonb를 {items, note}로, routine은 쌍 배열의 JSON 문자열로 저장(design.md 표에 적음). 깔끔히 하려면 routine jsonb·med_note text 칸이 맞지만 모델 변경은 승인 사항이라 보류.
  - db.js: 스냅샷에 care_card 1행, realtime 채널 추가, saveCard(upsert, updated_by/at), 고치는 중(cardEdit)엔 서버 값으로 덮지 않음(입력 중 내용 보호). cardShareIssue/cardRead는 Edge card-share.
  - Edge card-share: issue는 구성원 누구나(카드 화면의 공유 버튼이 가족에게도 보임), 코드 12자리 소문자+숫자, 기한은 n일째 KST 23:59:59. read는 로그인 불필요, 코드·기한 확인 뒤 그 가족방 카드·어르신 이름·주 간병인 이름/번호만 반환. care_card_links는 정책이 없어 클라이언트 직접 조회 불가(42501 확인).
  - index.html: card-save → saveCard(실패 토스트+reload), card-share-make → 서버 코드(?demo는 프로토타입 가짜 코드 그대로), ?card= 부팅 → cardview에 서버 카드. 없는/지난 링크는 같은 화면 안에 안내 한 줄(새 화면 아님).
  - 검증: 저장→행(when_anxious, updated_by), SQL로 행 수정→실시간 반영(약·메모·일과·연락처 모양 변환 OK), 링크 발급 "11월 7일까지", 127.0.0.1 탭(다른 익명 계정)에서 읽기 전용 표시·수정 버튼 0·전화 버튼, 만료 후 410 안내, 없는 코드 404 안내, 직접 조회 0행. 테스트 가족방 삭제.
  - 남김: 공유 링크 발급 시 클립보드 복사는 서버 응답 뒤라 브라우저에 따라 막힐 수 있음 → "링크 다시 복사" 버튼이 있어 괜찮다고 봄. 실기기에서 확인.
- Phase 2-5 안부 (사용자 "2-5 진행").
  - 프로토타입에서 실사용 쪽 '말로 남기기'는 이미 글 상자에 음성 인식으로 받아 적는 방식(목소리 녹음은 ?demo 전용). 그래서 서버는 글(cheers.body)만 받는다 — 설계 표 그대로.
  - db.js: 스냅샷 cheers 30개, realtime 채널, sendCheer(insert), markCheersRead(read_at null → now). apply: 주 간병인이면 unread = 안 읽은 개수, 처음 보는 안 읽은 글은 freshCheer(강조).
  - index.html: cheer-text-send 실사용 분기(서버 응답 뒤 '보냈어요', 실패 토스트), 가족 탭 열 때 markCheersRead. 'cheer-send'(문구 버튼) 핸들러는 화면에 버튼이 없는 프로토타입 잔재라 같은 분기만 넣어 둠.
  - 0013: cheers insert → notify_push('cheers.insert') → send-push 주 간병인 "지수 안부 / “글 앞 60자”".
  - 검증(브라우저 2세션): 가족 보내기 → 엄마 폰 실시간 목록·배지 1 → 가족 탭 → read_at 기록·배지 0. notification_log cheers.insert(no_subscription), pg_net 200, preview 문구 확인. 테스트 가족방 삭제.
  - 미확인: 실기기 푸시 수신, 삼성 인터넷·사파리 음성 인식.
- Phase 2-6 쉼 (사용자 "2-6 진행").
  - 데이터: rest_requests 그대로. kind는 'facility'|'home'(프로토타입 0|1), steps_done은 완료자 member_id 4칸, assignee=맡은 사람(주 간병인이면 self). 부탁 할 일(tasks '쉬는 날 신청 (m/d)')과는 칸 없이 라벨로 이어 준다(apply에서 taskIdx 복원).
  - 흐름: rest-ask → addTask(부탁, 가족 푸시) + restCreate(assignee null) / rest-start → restCreate(self) 또는 restAssign(null일 때만) / step-done·undo → rest_set_step / orgInput change → org_memo / 확정·되돌리기 → rooms.rest_used / rest-cancel → 행 삭제(프로토타입 '신청 그만두기').
  - 버그 발견·수정: 처음엔 steps_done 배열 전체를 update로 보냈더니 빠르게 연달아 누를 때 뒤늦게 처리된 옛 배열이 이겨 서버가 2/4로 남음(화면은 4/4, 푸시는 4건). → 0015 rest_set_step(p_id,p_step,p_member,p_assignee,p_org)로 jsonb_set 칸 하나만 원자 갱신. 재검증 통과.
  - 푸시(0014): steps_done에 완료자가 새로 들어온 칸마다 notify_push('rest.step', record+{step, actor}). send-push: 주 간병인+가족(도우미 제외, 완료자 제외), "쉬는 날 신청 n/4 / 지수가 ‘기관 찾기’ 단계를 마쳤어요. (11/7 시설에서 하룻밤)", 4단계는 "쉬는 날이 잡혔어요". dedupe는 event:id:step:member(되돌렸다 다시 마치면 재알림 없음). send-push dedupe 접미사를 day→(day ?? step)로 일반화.
  - 검증(브라우저 2세션): 엄마 부탁 → 가족 카드 0/4·부탁 당번 → 가족 기관 메모+1단계 → 엄마 상태 "지수가 알아보는 중 1/4"·부탁 할 일 맡음 → 2·3·4단계(되돌리기 포함) → 서버 [a,a,a,a]·rest_used 1·엄마 홈 "11/7 쉬는 날이 잡혔어요"·달력 '확정됐어요'·쉼 탭 "쉬는 날이 잡혔어요". 직접 신청 → 1단계 → 그만두기 → 행 삭제·가족 화면도 비움. 테스트 가족방 삭제.
  - 남김: 신청은 한 번에 한 건(프로토타입 그대로). 지난 날짜 신청은 조회에서 빠진다. 실기기 미확인.
- Phase 2-7 무소식 cron. 사용자에게 제안(11시, 먼저 전화 가족 1명, 2단계 14시 전원)을 설명 → "제안 시각으로 하되 주 관리자·주 간병인이 바꿀 수 있게" → ADR-012.
  - 0016: rooms.no_news_at time(KST, 기본 11:00) 칸 추가(사용자 요청에 따른 모델 변경). set_no_news_at(06:00~13:00, 주 간병인만). push_no_news(stage): 오늘 moods·sos 없는 가족방에 notify_push('nonews.first'|'nonews.second', {id:room, day, at}). cron no-news-first */5(15분 창), no-news-second 0 5(KST 14:00, no_news_at < 14:00인 방만).
  - send-push: members 조회에 sos_first·app_less·created_at 추가. nonews.first → sos_first 가족(앱 없는 가족 제외), 없으면 앱 쓰는 가족 중 먼저 들어온 사람. nonews.second → 가족·도우미 모두. 문구 "오늘 아직 엄마 소식이 없어요 / 먼저 안부 전화를 드려 보세요. 오후 2시까지 소식이 없으면 다른 가족에게도 알려요." 2단계 "오후 2시가 지났어요. 가족이 돌아가며 안부 전화를 드려 주세요." dedupe는 day.
  - 앱: 가족 탭 '연락처 관리' 상자에 "소식이 없을 때 가족에게 알리는 시각" 줄(오전 8시~오후 1시 버튼, 실사용만, ?demo 없음). 저장 버튼으로 set_no_news_at. S.noNewsAt은 스냅샷(rooms)에서.
  - 검증: SQL 임시 가족방(시각=지금-3분, 현우 sos_first) → 1단계 현우 1명(no_subscription), 재실행 duplicate, 기분 넣으면 0건, 2단계 지수·현우. 브라우저: 버튼 6개, 오전 9시 저장 → rooms 09:00 반영. 테스트 가족방 삭제.
  - 주의: notification_log는 pg_net이 비동기라 같은 SQL 세션에서 바로 조회하면 비어 보인다. net._http_response로 확인.
- Phase 2-9 정리 cron (0017). cleanup_old(): notification_log 90일, push_subscriptions dead_at 7일, invites·relink_codes·care_card_links expires_at 1일 지난 행만 삭제. cron 'cleanup' 0 19 * * *(KST 04:00). 가족방·기록 테이블은 손대지 않음(CLAUDE.md 절대 금지). 검증: 임시 가족방에 오래된 행 5종 + 최근 행을 넣고 실행 → 오래된 것만 각 1건 삭제, 최근 행·가족방 유지. 임시 가족방 삭제.
- Phase 2(파일럿 중 추가) 2-1~2-9 전부 서버 연결 완료(2-8은 11/3). 남은 것: 실기기 테스트(device-test.md), 파일럿 시작 절차(M4), 동의서 빈칸.
- 사용자 질문 "달력 기능 제대로 추가 되어있어?" → 실사용 달력 종합 점검(브라우저, 엄마·가족 세션): 서버 date 할 일(11/10 병원), 다음 달(12/15)·지난 달(10/26, ended) 월 이동 표시, 당번(11/7, 맡은 사람 이름), 쉬는 날(11/7, 엄마 쪽 '내 쉬는 날'·가족 쪽 '엄마 쉬는 날' 0/4), '+ 이날 일정 넣기' → tasks.date 저장·양쪽 점 표시, 지난 날짜엔 추가 버튼 없음. 모두 정상. 코드 수정 없음.
- 사용자가 구성원 권한 단계(2차 항목)에 관심 → RLS가 왜 바뀌는지 설명 후 요청으로 권한표 초안 `permissions.md` 작성(역할 3 × 기능 × 동작, 현재/제안/지키는 곳). 사용자가 제안 열을 고치기로. 확정 전에는 코드·정책 변경 없음(CLAUDE.md 2차 선구현 금지).
- 사용자 결정: 세부 권한 대신 역할 5개(주 간병인·주 관리자·가족·간병인·일일 도우미)로, 주 관리자가 승격·강등. 파일럿 전이니 지금 넣기. 주 관리자는 기본 1명이지만 여러 명 가능. → ADR-013, permissions.md를 5역할 기준표로 다시 씀.
  - 0018: role 5값(check 교체)·expires_at·주 간병인 부분 유니크·invites.role daily·member_until. my_room_ids/my_role이 만료를 제외, my_primary_room()을 관리자(primary·admin)로 넓혀 기존 함수 4개가 그대로 관리자용이 됨. can_edit()로 tasks·care_card·rest_requests insert/update/delete, slots insert/delete 교체(옛 정책 drop). rooms_update 관리자만, cheers_update 주 간병인만. rest_set_step: security definer + can_edit 검사 + 3단계 확정·되돌리기 때 rooms.rest_used 처리(가족이 rooms를 못 고치므로). set_member_role / transfer_primary(이전 주 간병인→가족) / remove_member(FK면 연결 끊기) / room_members(번호 가림).
  - Edge: invite-issue 역할 3종+일일 기간(KST 23:59)·권한(관리자 전부, 가족은 간병인·일일), invite-accept expires_at, relink·card-share 편집 역할만, send-push 만료 제외·쉼 단계 primary/admin/family·무소식 1단계 먼저 전화→주 관리자→첫 가족.
  - 화면: ROLE_LABEL·isManager()·canEdit(). 가족 화면 배너(주 관리자/간병인/일일 도우미·기간), 돌봄 팀 칩 역할 표시·(기간 끝남), 관리자용 '가족 연락처·역할 관리'(역할 버튼·주 간병인 넘기기·내보내기는 확인 2단계), 초대 종류 선택 상자, 간병인·일일 도우미는 할 일 넣기/빼기·연필·공유·당번 추가·재연결·초대 숨김. 역할이 바뀌면 화면 전환+토스트. 만료·내보내짐은 첫 화면+안내. 가입 화면에 일일 도우미 선택지(링크 as=daily). ?demo 불변.
  - 검증(브라우저 4출처: localhost 엄마·127.0.0.1 가족·127.0.0.2 간병인·127.0.0.3 일일): 역할별 화면·번호 가림·RLS 거부(42501)·함수 거부, 가족→주 관리자 승격(상대 폰 배너·관리 버튼 즉시), 일일 초대 코드 member_until, 일일 만료→첫 화면, 주 관리자가 자신에게 주 간병인 넘기기→두 폰 화면 교체, 내보내기→그 폰 첫 화면. 테스트 가족방 삭제.
  - 발견·수정: 확인 창 핸들러가 디스패처 변수 이름(a)을 잘못 써 ReferenceError → 수정. 내보내진 폰이 로컬 캐시 화면을 계속 보여 줌 → liveStart에서 'none'이면 첫 화면으로. 토스트 조사(이에요/예요, 으로/로) 받침 처리.
  - 남김: 실기기 미확인. 전화번호 가림의 실시간 채널 한계(permissions.md).
- 사용자 질문 "파일럿 단계 기능 다 추가됐나" → 점검 중 빈틈 2개 수정: 등급 신청 돕기 부탁(grade-ask)이 로컬에만 남던 것을 부탁 할 일로 서버 연결(가족 푸시), 가족 탭 "설치하지 않아도" 문구를 실사용에서 ADR-003(가족도 설치 후 가입)에 맞게 수정(?demo 원문 유지). todo의 끝났는데 안 지운 항목 8개 정리. 남은 기능 빈틈: 글꼴 동봉(다운로드 승인 필요)뿐.
- 실기기 기록(읽기만): 사용자 테스트 가족방 4개 생성됨. `최지운` 방은 가족 3명·푸시 구독 3개, notification_log에 sos.insert·moods.insert·members.insert 모두 **sent** → 실기기 푸시 전달 경로 동작(폰 화면 표시는 사용자 확인 필요). 한 방에 초대 7건 → 초대 과정에서 헤맨 흔적일 수 있음. 사용자 데이터는 지우지 않음(내 테스트 방만 id로 삭제).
- 호칭 검토(사용자 요청): 앱 화면은 프로토타입의 렌더 후 치환이 pRel 4가지를 모두 처리(남편→엄마/아빠, 아내→아빠/엄마, 부모님·그 밖→"이름 님"). 빈틈은 send-push가 항상 이름만 쓴 것 → 같은 규칙으로 맞춤(`carerTitle`, 받침 이/가·을/를). `preview:true`로 문구 확인 가능. 남은 선택지: 가족이 주 간병인을 부르는 말을 직접 고르는 칸(며느리→어머님 등)은 UI·칸 추가라 사용자 결정 필요.

## 아이폰 확인 기록 (단계마다 추가)
| 날짜 | 항목 | 결과 | 메모 |
|---|---|---|---|
| | 홈 화면 설치 | | |
| | 홈 앱에서 가입 후 로그인 유지 | | |
| | 앱 종료 상태 푸시 수신 | | |
| | 말로 남기기(음성 인식) | | |
- 아이콘 교체(사용자 제공 아트워크: 지붕·하트·세 사람): icon-192/512, 512 maskable(여백 버전), apple-touch 180, favicon-32, icon.svg. manifest에 svg 추가, head에 svg·32px 파비콘, sw.js 캐시 v2(새 파일 포함). 알림 아이콘(192)도 같이 바뀜.

## 2026-11-06
- 글꼴 동봉(사용자 승인): Google Fonts CSS(Chrome UA)로 받은 Noto Sans KR 가변 글꼴 서브셋 124개(.woff2, 총 3.8MB, 브라우저는 쓰는 조각만 받음)와 OFL.txt를 fonts/에, CSS의 주소를 /fonts/로 바꿔 noto-sans-kr.css로. index.html은 구글 링크 2줄 → 로컬 CSS 1줄. sw.js v3: CSS는 셸에, .woff2는 처음 받을 때 캐시(cache-first). 가변 글꼴이라 400·500·700·800 모두 한 파일 묶음으로 해결. 브라우저 확인: 구글 요청 0, 로컬 글꼴 로드.
- 사용자 요청으로 운영자 페이지 설계 문서 `admin-design.md` 작성(코드 없음): 이메일 로그인 운영자 + ops_users·ops_access_log, 앱 RLS는 그대로 두고 is_ops() 검사 운영 함수(읽기 6·쓰기 5)로만 접근, admin.html 한 장(점검판·가족방·알림·cron·지표·접근 기록), 결정할 것 9개 빈칸. 검토 단계 제안: 푸시 본문에서 할 일 이름 빼기(미결정), VAPID 키는 교체 대상 아님(Supabase 키만).
- 캘린더 연동 의견(밀어내기 권장, 끌어오기는 개인정보 부담 커서 2차 별도) → 사용자 요청으로 밀어내기 설계 문서 `calendar-feed-design.md` 작성(코드 없음): calendar_feeds 코드 테이블, Edge calendar-feed(issue/revoke/GET .ics), 내보내는 일정 규칙(날짜 할 일·당번·확정 쉬는 날, 반복 제외), 반영 빈도 한계 안내, 동의서 제3자 문구, 검증 항목, 결정할 것 8개 빈칸.
- 캘린더 연동(밀어내기) 결정·적용(사용자: 지금, 확정 쉬는 날만, 가족까지 발급, 이름 '곁에 캘린더', 제목 일반화, 가족방당 1개, 지난 범위는 보류 60일). 0019 calendar_feeds + cleanup_old에 철회 30일 삭제. Edge calendar-feed(verify_jwt 끔): GET /<code>.ics는 코드만으로, POST는 익명 JWT로 구성원 확인·발급은 primary/admin/family. .ics: VERSION 2.0, X-WR-CALNAME, REFRESH-INTERVAL PT1H, 하루 종일 VEVENT(UID task-/slot-/rest-<id>), 당번 날짜는 db.js와 같은 규칙. 화면: vCalFeed(달력 시트, 실사용만), S.calFeed, 핸들러 6개. privacy.html 6절에 제3자 제공 예외 문장(날짜·종류만, 기본 꺼짐). 검증(브라우저+curl): 발급→.ics 3건(매일 약·신청 중 쉬는 날 제외), 틀린 코드 404, 다시 만들기→예전 404, 끄기→curl 404(브라우저 fetch는 Cache-Control 15분 때문에 200으로 보임 — 캘린더 앱은 제 주기로 다시 읽으니 문제 없음), 간병인 403·버튼 없음, ?demo 불변. 테스트 가족방 삭제. 미확인: 실제 캘린더 앱 구독·반영 간격.
- 캘린더 구독 지난 일정 범위 60일 확정(사용자). 코드는 이미 60이라 주석·문서만 갱신.
- 사용자 보고: 폰에서 캘린더 "주소 만들기" → "가족방 구성원이 아니에요". 조사: 서버에 어젯밤 가족방 3개(아버님/어머님은 user_id null로 연결 끊김, 최승현·오승재는 연결됨). 오늘 16:43~17:00 익명 계정 여러 개가 새로 생겼고 구성원 행이 없음 → 폰의 익명 세션이 바뀌어(설치/저장소 분리/세션 유실) 서버에 "내 행"이 없는데, 주 간병인은 로컬 캐시 화면을 계속 보여 줘서 서버 호출이 전부 "구성원이 아니에요"로 실패. 수정: liveStart에서 'none'이면 주 간병인도 첫 화면으로(재연결 안내 토스트). 복구는 재연결 숫자(가족 폰 또는 대시보드 SQL) 또는 처음부터 다시 시작. 재연결 코드 서버 삽입은 자동 모드 권한으로 막혀 사용자에게 SQL 안내.
- 사용자 보고: "처음부터 다시 시작" 뒤 가족방 만들기가 "가족방을 만들지 못했어요"로 실패. 재현·원인: 다시 시작이 signOut까지 하는데 페이지를 새로 열지 않으면 DB.uid()가 처음 로그인 결과(window.sbReady)를 그대로 돌려줘 세션 없이(anon) rooms insert → RLS 거부. 수정: uid()가 지금 세션을 다시 확인하고 없으면 익명 로그인을 새로 한다. 브라우저 재현: 만들기→다시 시작→새 계정→만들기 성공. 서버에 사용자 시도 흔적(김지성 방, 구성원 행 user_id null)이 남아 있음 — 사용자 결정 뒤 정리.
- 사용자가 실제 캘린더 구독으로 확인 후 상세 표시 요청 → 결정 5 변경(3번: 제목에 이름, 설명에 시간·맡은 사람·쉬는 날 종류). calendar-feed 재배포, 달력 안내 문구·privacy.html 6절(할 일 이름·맡은 가족 이름 전달, 약 이름 주의) 수정. 동의서 원본(Docs)에도 같은 문장 필요.

## 2026-11-09
- 사용자 요청으로 테스트 가족방 정리: 11/6 17:38 "김지성" 방보다 먼저 생긴 4개(최승현, 아버님, 오승재, 끊긴 김지성 17:23)를 id·이름·시각 조건으로 삭제(가족방 cascade). 남은 방: 김지성(17:38), 영(17:53), 박근수(11/8). 가족방 삭제는 코드가 아니라 팀이 수동으로 한 것(CLAUDE.md 절차).
- 재점검(사용자 요청): 배포 파일 전부 200·최신 코드 반영·SW v3, cron 6개 3일간 6,057회 전부 성공, 알림 실패 0(no_subscription만), 구독 2개 생존, 익명 키만으로는 전 테이블 0행(코드 테이블은 401), 실사용 사이트 콘솔 오류 0. 코드 리뷰 9건 중 5건 수정: (1) .ics 75옥텟 줄 접기(RFC 5545) 추가, (2) 무소식 1단계는 가족·주 관리자에게만(간병인 fallback 제거), (3) Edge 4개·db.js의 내 구성원 조회를 limit(1)로 바꿔 행이 둘이어도 오류 대신 최근 행 사용, (4) 죽은 코드 setRestUsed 제거, (5) uid()는 "처음부터 다시 시작"으로 로그아웃했을 때만 새 익명 로그인(일시적 세션 누락으로 계정이 바뀌지 않게). members 조회를 Promise.all 안으로. 재배포 5개 함수. 남김: 푸시 본문의 할 일 이름(사용자 결정 대기), room_members 역할 재평가(미미), fetch_count 경합(미미).
- 푸시 본문의 할 일 이름·안부 글: 사용자 결정 '지금처럼 유지'. privacy.html 6절 문장을 실제 동작에 맞게 교체(알림에 할 일 이름·맡은 가족 이름·안부 글 앞부분 포함, 약 이름 표기 주의 안내). 동의서 원본(Docs)에도 같은 문장 필요. send-push 주석 갱신(코드 변경 없음, 재배포 불필요).
- 방·인원 한도 점검: 코드상 상한 없음(주 간병인 1명·캘린더 주소 1개만 방당 하나). 실질 한도는 무료 플랜(동시 접속 200·초당 메시지 100·DB 500MB 중 17MB). 발견: 같은 방 같은 이름이면 화면이 섞임, cron 실행 기록 하루 2천 줄 누적. 사용자 결정 A → 0020: members (room_id, lower(trim(name))) 유니크, add_app_less_member 검사, invite-accept 409 안내(앞뒤 공백·대소문자 무시, 유니크 위반도 같은 문구), cleanup_old에 cron.job_run_details 7일 삭제. 브라우저 검증: 같은 이름 2회 거부, '이름(딸)' 성공. 화면을 ID 기준으로 바꾸는 방법 B는 2차.

## 2026-11-10
- 사용자 보고: 새 방의 초대 코드로 상대가 못 들어옴. 조사: 오늘 코드 2개(김지성 12:33, 김철수 12:35) 모두 미사용, invite-accept 정상, 배포 사이트에서 링크→가입 전 과정 재현 성공. 원인 재현: 초대받은 폰에 예전(삭제된) 가족방 캐시가 남아 있으면 부팅이 가입 화면을 건너뛰고 캐시 화면→서버 'none'→첫 화면으로 초기화되며 초대 코드 안내가 사라짐(테스트 방을 지운 뒤 생기는 상황). 수정: resetToStart()가 초기화 뒤 보관된 초대 코드(S.joinCode 또는 pendingJoin)가 있으면 바로 가입 화면으로. 로컬 재현으로 가입 화면 진입 확인. 임시 우회: 첫 화면 '초대 코드가 있어요'에 코드 입력(이미 동작). Supabase 로그는 MCP·관리 API 권한 부족으로 못 봄.
- 사용자 "이름 옆에 고유코드" 제안 → 겹칠 때만 자동 구분으로 구현(초대 가입): 관계가 다르면 '이름(관계)', 같으면 '이름(2)', 응답에 name·renamed, 폰은 서버가 정한 이름을 쓰고 안내 토스트. 같은 폰 재가입은 기존 이름 반환. 없는 코드 안내 문구 보강, 함수 로그(console)에 시도 기록(대시보드 Edge Functions → invite-accept → Logs에서 확인 가능). 사용자 "지금도 안 된다" 재보고: 12:43 익명 계정 2개가 생겼으나 구성원 행 없음 → 상대 폰이 서버까지는 닿았고 가입 단계에서 멈춤. 코드 3개(252824·835875·252772) 모두 미사용·유효. 폰에 뜬 문구 확인 요청.
- 사용자 요청 "초대 링크를 항상 우선": 부팅 때 초대 코드가 있으면 폰에 남은 가족방보다 먼저 가입 화면(옛 방 이름 숨김, ‘지금 쓰는 가족방으로 돌아가기’ 버튼은 폰에 방이 있을 때만). invite-accept가 이 폰이 다른 방 구성원이면 { ask_move, current }로 되묻고 move:true면 ADR-008 규칙으로 옮김(같은 익명 계정 유지, 응답 moved). 브라우저 4원점으로 가족 폰·주 간병인 폰 옮기기 확인(서버 행: 가족 행 삭제, 주 간병인 행 user_id null), 테스트 방 2개 삭제. ADR-014. 발견: 토스트처럼 esc()를 거치지 않는 문장에 ‘순자’·‘영수’가 든 실제 이름이 오면 호칭 치환으로 바뀌어 보인다(테스트 이름 ‘링크우선순자’가 토스트에서 ‘링크우선링크우선민수’로). 프로토타입 치환 규칙의 한계 — 파일럿 가족 이름에 해당하면 손봐야 함.
- 사용자 "푸시 알림이 안 와": notification_log·net._http_response 확인 — 트리거→pg_net→send-push는 전부 200, 김철수 방 오승재·송명재 모두 no_subscription. 살아 있는 구독 행은 옛 방(김지성/오승재 10:21, 박근수/이정숙, 영/고은)에만. 원인: 같은 아이폰이 새 방에서 Push.sync로 구독을 저장할 때 endpoint 유니크 충돌 → 옛 방 행 UPDATE → RLS(옛 방 구성원 아님)에 막혀 조용히 실패. 조치(사용자 선택 '빠질 때 지우고 들어올 때 다시 등록'): detachThisPhone이 연결 끊기 전에 구독 행 삭제, invite-accept move가 예전 방 행의 구독 행 삭제, 옛 구독 행 2개(김지성/오승재·박근수/이정숙) 수동 삭제. 가짜 구독 행으로 두 경로 검증, 테스트 방 2개 삭제. 남는 구멍: 삭제가 실패(오프라인)하면 그 폰은 다음 방에서 또 막힘 → 반복되면 security definer 저장 함수로. 발견: members.last_seen_at은 재연결 때만 기록돼 늘 비어 있음(방 흔적 해결안 4번).
- 사용자 "알림 여전히 안 와" 재확인(14:51): 김철수 방 두 구성원 구독 행 여전히 0, 14:50 이벤트도 no_subscription. 클라이언트 저장 경로(DB.savePushSubscription → RLS insert·upsert)는 브라우저 테스트로 정상 확인 → 폰 쪽 원인(앱을 완전히 다시 안 열었거나, '알림 받기'를 안 눌렀거나, 홈 화면 앱이 아닌 사파리). 원격에서 가릴 수 있게 DB.start에서 members.last_seen_at 기록 추가(기존 칸, 스키마 변경 없음). 테스터 안내: 앱 완전히 닫고 다시 열기 → '알림 받기' 상자가 뜨면 누르기 → 아이폰 설정 → 알림 → 곁에 허용 확인.
- 재설치로 알림이 온 원인 분석(재연결 14:53:01 → 구독 14:53:04 → sent): 아이폰 홈 화면 앱이 안 꺼져 '열 때 한 번' 저장이 재시도되지 않음 + 재설치로 권한이 초기화돼 '알림 받기'가 다시 뜸. 사용자 결정 '온오프 줄 + 자동 재등록 같이': push.js resync(5분·실패 재시도)·disable(3초 타임아웃), db.js removePushSubscriptions, index.html vPushRow(가족 화면 한 줄)·push-on/off·pushResync(visibilitychange·pageshow)·KEEP pushOff. 브라우저로 상태 5종·끄기(서버 행 삭제·폰 저장)·켜기·끈 폰 건너뜀 확인, 테스트 방 삭제. ADR-015, brd 1차 변경. 실기기 확인은 남음(송명재 폰 구독 아직 없음).
- 사용자 "주 간병인인데 승격·강등이 안 보여": 기능은 가족 탭 → 가족 연락처 관리 패널 안(구성원별 주 관리자·가족·간병인·주 간병인 넘기기·내보내기 버튼)에 있었으나 주 간병인 화면의 버튼 글자가 "가족 연락처 관리"뿐이라 찾기 어려웠음. 버튼 글자에 "·역할"을 넣고 패널 안내 문장에 역할 바꾸기 설명을 한 줄 추가(문구만, 기능 변경 없음). 브라우저로 주 간병인 화면 렌더 확인.
- 사용자 "주 간병인 외에는 알림 설정이 안 떠": vPushRow가 주 간병인 가족 탭(vFamily)에만 있었음. 주 관리자는 가족 연락처·역할 관리 패널 안에 "이 폰의 알림" 줄, 가족·간병인·일일 도우미는 가족 화면(vChild) 맨 아래 "이 폰의 알림" 카드로 추가. 브라우저로 역할 4종 위치 확인.
- 사용자 "일일 도우미가 138775를 넣으면 없는 숫자예요": 서버 코드·peek는 정상(배포 사이트 브라우저·curl 모두 kind=invite usable). 원인: relinkPeek가 모든 실패(라이브러리 미로드·익명 로그인 미완료 401·통신 오류)를 kind none으로 돌려 "없는 숫자예요"로 안내 + relink 함수가 peek에도 로그인을 요구. 조치: relinkPeek → kind error 구분, join-code-go는 DB.uid()로 로그인 먼저(실패 시 "서버에 연결하지 못했어요"), peek 실패 시 "숫자를 확인하지 못했어요", relink peek 로그인 없이 응답 + 함수 로그, 일일 도우미 role 전달, supabase-js 2.49.1 직접 호스팅(js/vendor, CDN 차단 대비, sha256 33d253ec…), sw v4 셸에 포함. 폰에서 실제로 어느 실패였는지는 미확인 — 다시 시도하면 새 문구로 구분 가능.
- 사용자 요청 "일일 도우미 기한 1일·1시간 전 알림": 0021 push_daily_expiry() + cron daily-expiry(*/5). 기간은 늘 KST 23:59:59라 하루 전은 전날 18:00(자정 직전 알림 피함), 1시간 전은 22:59. 받는 사람은 본인 + 주 간병인·주 관리자(내 결정, brd 즉시 알림 표에 기록). send-push daily.expiry 문구 공통. 테스트 방으로 d1·h1 각각 로그 생성·dedupe 확인 뒤 삭제. 참고: dbtool 다중 문장은 한 트랜잭션이라 pg_net 응답은 다음 호출에서 봐야 함.

## 2026-11-11
- 메인·쉼 개편 시안 결정 완료(시안→선택 방식, 아티팩트 9장). 결정: 큰 글씨형 메인(지금 할 일 청록 카드 + 시간순 목록 + 아래 이번 주 한 줄 달력·당기면 한 달), 기분 3버튼·도와주세요 화면에서 제거, 루틴 아침·점심·저녁, 할 일 종류 6종(색·아이콘 고정), 아이콘은 기본형 이모지를 Noto Emoji 평면 글꼴로 흰 바탕+색 테두리, 평면 스타일(그림자·그라데이션 없음), 쉼=하루 돌봄일기(구간 채움형 5점 막대 + 글 + 가족 전파), 가족 홈 상단 일기 카드, 알림 diary.insert. redesign.md에 데이터 변경(0022: tasks.kind/slot/paused, diaries, diary_reads)·RLS·cron 변경·구현 순서 6단계 정리. 미결: ?demo 처리, 도와주세요 완전 제거 확인, 가족 일기 작성 허용.
- 사용자 요청: 돌봄일기 보낼 때 간병인 본인 상태(좋아요/안 좋아요) 팝업. 시안 3안(하단 시트·가운데 카드·화면 안 펼침) + 문구 제안 → 결정: 1안 디자인(가로 선택 2개 + 이대로 보내기)을 가운데 카드로. 확정안 아티팩트 9NKr9VNvvSDjYr6qK45jEd. redesign.md에 carer_mood 칸·가족 화면·알림 반영 추가. 문구(요청 vs 제안)·건너뛰기 줄은 미결.
- 간병인 상태 팝업 문구 확정: 요청 문구 그대로("본인의 상태는 어떤가요?" / 좋아요·안 좋아요). 고른 뒤 안내·가족 화면 문구는 제안대로, 건너뛰기 줄은 작게 유지. redesign.md 반영. 개편 R1 설계 결정 완료 — 남은 것: ?demo 처리, 도와주세요 완전 제거 확인, 구현 시작 신호.

## 2026-11-12
- 팀원 프로토타입 v2_3.html 수령(사용자: 디자인만 기억). 레포 사본 docs/team/, 화면 PNG 3장(home·rest(마음 날씨)·mindpop). 특징: 평면 토큰(accent #1E6B66, shadow none), 홈 상단 이번 주 한 줄+점, 쉼=마음 날씨 하늘 슬라이더(비~맑음)+주간 미니 하늘+흐린 날 3일 넛지+한 마디 메모(공유 토글), 저장 뒤 팝업, 약 알림 대화상자, 도와주세요 유지. 반영 여부 미결 — R1과 비교 요청 대비.
- 사용자 요청 시안: 1번(메인=팀원 안, 쉼=우리 돌봄일기 형태 + 척도에 따라 바뀌는 하늘) 3개, 2번(메인=우리 확정안, 쉼=1번과 같음) 3개. 메인 변형 1-1 팀원 그대로 / 1-2 +종류 아이콘·시간대 / 1-3 +지금 할 일 띠, 쉼 변형 A 큰 하늘 히어로 / B 카드 안 하늘 배너 / C 하늘 배경 카드(점수 4·2 두 상태). 평면 하늘 SVG(그라데이션 없음). docs/redesign-r1/alt-team/ 에 PNG 9장·review2.html.
- 사용자 "하늘 파라미터·선택 척도를 팀원 것으로": 팀원 v2_3의 skySvg·skyThumb·skyWord·miniSky와 슬라이더 CSS(그라데이션 트랙·흰 손잡이에 하늘 아이콘)를 그대로 가져와 쉼 A/B/C 재작성(review3.html). 5점은 유지하되 손잡이가 5칸 눈금에 붙음, 칸 글자(매우 안 좋음~매우 좋음) + 양끝 "비가 와요/맑아요". 점수 4·2 두 상태 PNG 6장 교체(alt-team/rest-*.png).

## 2026-11-13
- 사용자 요청: 지금까지의 중요한 결정·발견·작업 방식을 에이전트용 문서로. agent-notes.md 작성(현재 상태, 사용자 작업 방식, 절대 조건, 결정 요약, 버그 원인표, 서버 구조, 도구 사용법, 디자인 원칙, 미결, 문서 지도). CLAUDE.md 읽기 순서 0번에 추가. 앞으로 결정·버그가 생기면 adr/log와 함께 이 문서도 갱신한다.
- 사용자 요청: 돌봄 카드 "공유하기" 대신 "저장하기"(한 장 이미지로 앨범 저장) + 스크린샷처럼 부드러운 저장 확인 팝업. 시안만: 카드 화면(저장하기 버튼, 링크 공유는 작은 링크), 저장 직후 A 스크린샷식 썸네일 / B 미리보기 시트(앨범에 저장·다른 앱으로) / C 가운데 작은 카드, 저장 이미지 한 장. docs/redesign-r1/card-save/. 기술 제약: 웹앱은 앨범에 직접 쓰지 못함 — 안드로이드 크롬은 다운로드(갤러리에 보임), 아이폰은 공유 시트의 "이미지 저장" 필요 → B가 두 폰 공통 흐름. 구현 미착수.
- 사용자 방향 전환(R2): 대상을 주 간병인·가족 둘로, 가족이 주 관리자 역할 전부, 주 간병인 화면은 팀원 v2_3 그대로, 가족 화면은 같은 느낌. 시안: v2_3에 상태 주입해 주 간병인 4탭·가족 4탭 8장(docs/redesign-r2, make_r2.js). 준비: redesign-r2.md(결정·차이표·데이터 최소 변경=family→admin, minds 테이블·뷰·트리거, 이식 계획·체크리스트·질문 3개), drafts/0023 미적용. R1은 보류. 구현 미착수.
- R2 질문 답: 돌봄일기는 추후 돌봄 카드 쪽에 작게(설명 대기), 도와주세요 유지, 돌봄 카드 버튼은 "저장하기"(앨범 이미지, 팝업 모양 미정·B 기본). redesign-r2.md §6·todo 반영. 구현 시작 신호는 아직 없음.

## 2026-11-14
- 사용자 "구현 전에 이미지로": R2 최종 10장(주 간병인 5: 오늘·쉼·돌봄 카드(저장하기)·저장 시트 B·가족 / 가족 4 / 앨범 저장 이미지 1) docs/redesign-r2/final. 생성기 make_r2b.js. 구현 미착수.
- R2 구현(사용자 "시작해줘" → "잠시만" → "가족 홈 부탁하기 없애고 가족 탭은 보낸 안부, 이 둘만 바꿔 그대로 진행"): 0023 적용(family→admin, minds·minds_shared·minds_push·push_no_news 교체·realtime), invite-issue(가족=admin)·send-push(minds.insert) 배포. index.html 은 첫 커밋(a04c6da)을 기준으로 3방향 병합(merge-file --diff3, 충돌 25곳 규칙 스크립트) → 팀원 v2_3 화면 + 우리 live 분기. 병합에서 빠진 설치 안내 상수·sw 등록·개인정보 링크 복구. 가족은 `FAMV()` 분기로 같은 4탭(vChild·돕는 분 초대·가입 역할 칩은 ?demo 전용). db.js: minds_shared 읽기·saveMind upsert·채널 minds.
- 적용 중 발견 ①: `invites.role` 체크 제약(family/helper/daily)이 admin 발급을 막음 → 0023 6번에서 admin 추가. ② `minds_shared` 뷰가 기본값(소유자 postgres 권한)이라 RLS 를 우회해 다른 가족방 minds 까지 읽힘 → `security_invoker=true` + anon/authenticated 권한 정리(0023 7번). ③ db.js 의 minds 매핑이 주 간병인 전용 블록 안에 들어가 가족에게 빈 배열 → 블록 밖으로. ④ `case 'card-save'`(카드 구역 저장)가 이미 있어 새 핸들러가 죽은 코드 → `card-img` 로 이름 변경.
- 돌봄 카드 저장하기: `cardImage()`(캔버스 2배, 시안 review4.html 5번 모양: 머리 띠·약·일과·불안·좋아요/피해요 상자·연락처·119 바닥) → 'cardsave' 시트(앨범에 저장·다른 앱으로·닫기). 앨범 저장은 안드로이드 `a[download]`, 아이폰은 `navigator.share({files})` 공유 창 '이미지 저장'(터치 직후 호출). 공유 링크는 '링크로 보내기 ›' 작은 링크.
- 브라우저 확인(localhost=주 간병인, 127.0.0.2=가족; 127.0.0.1 은 거부됨): 가족 홈 인사말·마음 날씨 띠·부탁하기 없음·'내가 할게요'→주 간병인 "맡았어요", 가족 쉼 읽기 전용·안부 남기기·대신 신청(뒤로=쉼), 가족 탭 보낸 안부→주 간병인 배지→읽음 표시, 역할 버튼 [가족][주 간병인 넘기기][내보내기], 도와주세요→가족 카드→확인했어요→주 간병인 표시→괜찮아졌어요, 저장 이미지 760×1428 생성·시트, ?demo 는 v2_3 그대로. 테스트 방(박정자·김성희) 삭제.
- 미결로 남김: 주 간병인 홈 도와주세요 진입 버튼(v2_3 에 없음), 실기기 앨범 저장·푸시 수신, 보여 주기 끔 동작. 문서: brd(1차 변경 3줄·즉시 알림 표)·design(minds·화면 표·알림 표)·test(R2 절·4장)·adr ADR-016·todo R2 체크·agent-notes §0·4·5·6·7·8·CLAUDE.md.
- 사용자 요청(버튼 글씨·위치 다듬기, 도와주세요 제외): 두 원점 캡처(430×880)로 점검. 고친 곳 — ① 가족 탭 '가족 연락처·역할 관리 · 도와주세요 때 전화할 사람' 링크가 두 줄로 꺾여 왼쪽 정렬되던 것 → 실사용 문구 '가족 연락처·역할 관리', link-btn 가운데 정렬. ② 역할 관리 패널의 혼자 켜진 [가족] 버튼 제거(버튼은 [주 간병인 넘기기][내보내기]), 설명 문구를 역할 둘 기준으로. ③ 돌봄 카드 '링크로 보내기'를 누르면 상자가 하단 버튼 뒤에 숨던 것 → 열 때 맨 아래로 스크롤(scrollIntoView·smooth scrollTo는 먹지 않아 scrollTop 직접 대입). ④ 가족 화면 '엄마 일'·'엄마가 쉬고 싶은 날' → 주 간병인 이름. ⑤ 쉬는 날 4단계 '이 단계 마쳤어요'가 카드 왼쪽에 작게 붙던 것 → 가로로 꽉 차게(step-go). sw 캐시 v6. 테스트 방(박정자·김성희) 삭제. 참고: 배경 탭은 CSS 애니메이션이 느려 캡처가 흐리게 나온다 — 캡처할 탭을 tabs_select로 앞에 둔다.
- 사용자 요청 "메인 일정 추가에 시간까지 설정": 할 일 넣기 시간 칩에 '시간 정하기' 추가(TIME_PICK). 누르면 `<input type=time>`(draftTimeIn)이 열리고(가능하면 showPicker), 고른 시각은 S.draftAt(HH:MM) → 칩 글·알림 칩 "오후 3시 30분에 알려 주기"(timeLabel), 저장 시 time_desc "오후 3시 30분"·alarm_at 그 시각. 시각 없이 저장하면 "시간을 골라 주세요". 목록의 '알림 08:00' 표기도 '알림 오전 8시'로, 시간과 같으면 '알림 켬'. cron(task-alarm)은 alarm_at이면 시각 무관하게 보내므로 서버 변경 없음. sw v7. 테스트 방 삭제.
- 사용자 피드백(할 일 넣기의 누구 일 선택 버튼이 어색): 베이지 띠 안의 흰 알약(글씨 왼쪽 정렬, 폭 다름) → 질문 글 "누구 일인가요?" + 같은 폭 테두리 버튼 둘, 글씨 가운데, 고른 쪽은 청록 채움+체크(다른 칩과 같은 규칙). sw v8.
- 사용자: 간병천국(케어톡)·효도폰 약 복용 알림 앱 화면·앱스토어 링크를 디자인 레퍼런스로 공유. 요청 "기존 날씨(기분) 파라미터 등은 그대로, 박스·디자인·폰트만 반영한 시안 각 2개". 방법: 우리 index.html(?demo, 팀원 v2_3 화면)에 테마 CSS만 얹어 헤드리스 크롬으로 렌더(docs/design-ref/make_ref.js → out/). 시안 4장(오늘+쉼 한 장씩): 간병천국 A(흰 카드 20px·노랑 #FFC400 버튼에 검정 글씨·회색 칸·Pretendard) / B(간병일지의 연한 민트 바탕 #EEF3F3·노란 테두리 칩·회색 아이콘 타일 체크·'필수' 라벨) / 효도폰 A(연회색 #F3F5F7·초록 #1B8A4D·오른쪽 48px 둥근 체크·색 점·민트 "모두 했어요" 띠·떠 있는 알약 탭) / B(A + 진행 원 1/4 + 이번 주 띠를 완료 채움·오늘 테두리·예정 점선 동그라미로, 일요일 빨강). 하늘·슬라이더·주간 미니 하늘·할 일 구조는 그대로. 선택 대기(구현 전).
- 디자인 레퍼런스 시안: 사용자 "일단 기억만 해놔" → 보류. todo 미결·agent-notes §0·메모리에 기록, 화면 변경 없음.
- 사용자 요청(돌봄 카드에 '특이사항' — 기본은 가장 최근 1건, '전체 이력 보기'로 이전 기록, 시안 먼저): docs/card-notes/make_notes.js(index.html ?demo 돌봄 카드에 DOM·CSS만 얹어 헤드리스 렌더) → out/notes-{a,b,c,d}.png. A 카드 맨 위 구역(최근 1건 + 전체 이력 보기 → 세로 타임라인) / B 종이 바깥 별도 카드(오늘 '이번 주' 상자처럼, 머리줄 '이력 보기' 알약, 날짜 블록 줄) / C 카드 맨 아래 메모(따뜻한 메모 상자 + 바로 적는 칸 + 이력 링크) / D 종이 아래 카드 + 이력은 아래 시트. 예시 글 4건(순자·지수·찬우). 구현 전·선택 대기. 구현 시 서버 테이블(care_notes: room_id, member_id, body, created_at) 추가가 필요해 먼저 물어야 함.
- 사용자 선택: 특이사항 기본 모습은 B(종이 위 별도 카드·날짜 블록·'이력 보기' 알약), 이력 보기는 A(같은 자리 세로 타임라인) → 조합안 E 렌더(docs/card-notes/out/notes-e.png). 서버 초안 supabase/drafts/0024_care_notes.sql(care_notes: room_id·member_id·body·created_at, 보기 전원·쓰기 can_edit·지우기 본인, realtime, 알림 없음) — **미적용, 사용자 확인 대기**.
- 사용자 확인("네, 구현해줘") → 특이사항 구현: 0024 care_notes 적용(5칸·정책 3·realtime·replica identity full), db.js(스냅샷 최근 60건·addNote·deleteNote·채널), index.html vNotes(E안: 종이 위 카드, 최근 1건 날짜 블록 줄, 2건부터 '이력 보기 (N)' → 타임라인·접기, 연필 → textarea+말로 남기기, 본인 글 '지우기'), 시연 예시 4건. permissions 줄·brd·design·test·todo. 브라우저 두 원점: 주 간병인 2건 → 가족 폰 실시간 → 가족 1건 추가 → 남의 글 delete 는 RLS 0행 → 주 간병인 본인 글 지우기. sw v9. 테스트 방 삭제.

## 2026-11-14 (v3 연동, v3-design 브랜치)
- 사용자: 팀원 v3_1 프로토타입 + 연동 지시문. 단계별·허가 방식. 답: ① 도와주세요는 v3 화면에서 빼되 서버 기능은 남김 ② 가족은 v3 별도 화면(screen='child', 탭 오늘·엄마 마음·돌봄 카드·설정) ③ 특이사항 빼고 간병일지로 ④ 알림 켜기/끄기·캘린더 구독·역할 관리·개인정보 링크·시간 정하기는 화면에서 뺌 ⑤ rooms.big·마음 말하기 푸시 진행 ⑥ Pretendard·PDF 도구 동봉 ⑦ 우리 앱 주소에 적용.
- 2단계(서버 변경 없음): 3방향 병합(base v2_3, ours index.html, theirs v3_1) 충돌 44곳 규칙 해소(화면·CSS·문구 v3, live 훅 ours) → 화면 함수 13개는 v3 원문으로 되돌림. 예외: vCardView(링크 오류 안내), vJoin(가족방 옮기기 상자·이전 방 이름 가림), vFamily '처음부터 다시 시작' 문구(실사용은 "이 폰을 가족방에서 뺄까요?" — v3 원문 "기록을 모두 지울까요?"는 실제 동작과 달라 유지). 빠진 v3 핸들러 4개(fab·contacts-open·ob-more·ob-dem) 보충, 중복 vSheet·vFamily 닫는 괄호 정리.
- 실사용 연결: 가족 라우팅 child 복구(boot·liveStart·가입·db.js 역할 변경), kid-take → DB.takeTask, cheer-kakao-send → 카톡 공유 + DB.sendCheer(저장 뒤에만 '보냈어요'). theme-color·manifest #F2EEE8, sw v10 셸에 Pretendard css·PDF 도구.
- 동봉: Pretendard Variable 1.3.9 dynamic subset(woff2 92개, 3.1MB, OFL) fonts/pretendard/, html2canvas 1.4.1(sha256 e87e5507…)·jsPDF 2.5.1(98ccf17a…) js/vendor/. 글꼴 조각은 처음 쓸 때 캐시(전부 미리 받지 않음).
- 확인(브라우저): ?demo 주 간병인 4탭·가족 4탭·간병일지 오류 0, 글꼴 Pretendard(로컬). ?live 주 간병인 방 → 가족 가입 → 가족 별도 화면, '내가 할게요' 서버 taken → 주 간병인 '맡았어요', 가족 안부 서버 저장, 외부 CDN 요청 0. 테스트 방 삭제.
- 남은 것(3단계, 허가 필요): 간병일지 서버(care_notes에 day·고치기), rooms.big(엄마 글자 크기), 마음 말하기 푸시, 특이사항 화면 코드 정리, 비행기 모드·실기기 확인. 개인정보처리방침 링크는 화면에서 뺐음 — 파일럿 전 동의 화면에 다시 필요.
- v3 3단계(사용자 "3단계 진행"): 0025 적용 — care_notes 에 day(KST)·updated_at·(room,member,day) 유니크·본인 update 정책 → 간병일지 저장소, rooms.big, mind_tell(p_room) 함수(primary 만, notify_push 'mind.tell', record.id=방:날짜로 하루 한 번), rooms 를 realtime publication 에 추가(없어서 가족이 바꾼 글자 크기가 엄마 폰에 안 오던 것 발견). send-push mind.tell(가족 전원, 제목 "○○ 소식", 본문 "요즘 마음이 힘들다고 하셨어요…") 배포. db.js saveDiary(upsert)·setBig·mindTell, 스냅샷 diary·big. index.html diary-save·mom-big·me-big·mind-tell 서버 연결(마음 말하기는 서버 응답 뒤에만 '전했어요'), 특이사항 CSS 제거. 브라우저: 주 간병인 일지 쓰기·같은 날 고치기(1행 유지) → 가족 폰 '지난 기록'에 보임, 가족 일지 → 주 간병인 폰 실시간, 가족이 엄마 글자 크기 크게/보통 → 엄마 폰 2초 안 반영, mind_tell → notification_log mind.tell(테스트 가족은 구독 없어 no_subscription). 테스트 방 삭제.
- v3 main 배포(3e94339): 배포 주소 확인 — ?demo 탭 5종·가족 화면 오류 0, Pretendard·PDF 도구 우리 서버에서 로드, 외부 요청 0. 실사용 첫 화면 설치 안내, sw 등록, theme-color #F2EEE8, supabase 연결. agent-notes §0·todo(v3 남은 확인) 갱신.
- 아이폰 홈 화면 앱 상단 흐림(사용자 캡처): 첫 줄 인사말이 iOS 26 상태 표시줄 아래 흐림 막(scroll edge effect)에 걸림. 원인 = viewport-fit=cover 로 화면을 상태 표시줄 밑까지 깐 것. 사용자 선택 A: viewport-fit=cover 제거(화면이 상태 표시줄 아래에서 시작), html 바탕 #F2EEE8, sw v11. 영향: 쉼 탭 날씨 색이 상태 표시줄까지 이어지지 않음(v3 지시문 6장과 다름 — 사용자 결정). 실기기 확인 대기.
- 상단 흐림 A안(viewport-fit 제거) 실기기에서 변화 없음(사용자) → 되돌리고 B안: 홈 화면 앱(display-mode: standalone)에서만 .phone 위 여백 +28px, viewport-fit=cover 복원, sw v12.
- B안이 아이폰에서 안 먹음(사용자 캡처: 배치 그대로). 원인 추정: 아이폰 홈 화면 앱에서 (display-mode: standalone) 미디어 쿼리가 맞지 않음(navigator.standalone 방식). JS 판별(STANDALONE)로 html.pwa 를 붙이고 같은 여백 규칙을 html.pwa 에도. sw v13.
- 사용자 캡처(달력 오늘 칸 동그라미가 네모 안에서 위로 쏠림)·도형 점검(430px 캡처 16장, docs/v3/make_audit.js): ① 달력 날짜 칸 숫자 동그라미를 칸 가운데로, 일정 점은 칸 아래 따로(브라우저 측정: 칸 중심 = 동그라미 중심) ② 다 한 일 접기 화살표(⌄ 글자 처짐) → 가운데 꺾쇠 ③ 엄마 마음 막대 값이 작을 때 채움이 반쪽 원으로 찌그러짐 → 값 있는 날만 최소 높이 44px. 그 밖의 화면(오늘·쉼·돌봄 카드·설정·간병일지·저장 팝업·가족 화면)은 어긋남 없음. sw v14. 그리고 상단 흐림은 B안(html.pwa 여백) 뒤 해결(사용자 캡처에서 인사말 선명).
- 사용자: 쉼 날씨 상태 글씨가 붙음 + 글씨 이상한 곳 찾아 수정. 원인: .wx-huge/.w4-huge 자간 -7·-8px(124~132px)이 Pretendard에서 글자끼리 닿음 → -.02em, .dn-c/.rg-c 큰 숫자 -.01em. 375px 캡처 점검: 작은 글씨가 한 낱말만 다음 줄로 떨어짐(설정 "…골라/주세요", 엄마 마음 안내 "…권해/보세요") → body text-wrap:pretty, 작은 글씨·안내 text-wrap:balance. 잘림·화면 밖 넘침은 없음. sw v15.
- 사용자: 가족 화면 쉼(엄마 마음)·오늘 탭에 공유했는데도 "공유하지 않았어요/비공개예요". 원인: db.js 가 '보여 주기' 값을 주 간병인 폰에만 넣음(가족 폰은 늘 false) + 스위치가 오늘 기록에만 저장(오늘 기록 없으면 폰에만). 수정: 가장 최근 기록의 share = 지금 설정, 가족은 켜져 있으면 이번 주 값 표시(한 마디는 그 기록 공유 때만, 뷰가 가림), 스위치는 오늘 기록 없으면 최근 기록에 저장(DB.setMindShare). 두 원점 확인: 켬 → 가족 "많이 흐려요"·한 마디, 끔 → 가족 비공개(실시간). sw v16.
- 사용자: 안드로이드 뒤로 가기에 앱이 바로 꺼짐 → B안 구현. 보이지 않는 되돌림 칸(history.pushState, 주소 그대로) + popstate 에서 열린 것부터 닫기(팝업·시트·간병일지·입력칸·카드 구역·쉬는 날 단계·가족 탭·다른 탭 → 오늘·첫 화면 이전 단계), 화면 버튼과 같은 data-act 를 불러 애니메이션 그대로. 오늘 탭에서는 토스트 "한 번 더 누르면 나가요", 2초 안에 다시 누르면 나감(그 뒤엔 되돌림 칸 다시). 브라우저에서 순서 확인. sw v17.
- 사용자 요청 문구: 돌봄 카드 고치기의 "+ 한 줄 추가" → 약 "+ 약 추가", 하루 일과 "+ 일과 추가", 연락처 "+ 연락처 추가" (pairEdit key별). sw v18.
- 사용자: 돌봄 카드 줄 추가 후 입력 안 하면 "입력하라는 문구"가 사라짐 + 지우기 버튼 없음. 원인: 줄 추가가 카드 데이터에 빈 줄을 바로 넣고 취소해도 되돌리지 않아, 비어 있던 구역의 "아직 비어 있어요. 연필을 눌러 적어 주세요" 대신 빈 줄이 남음. 수정: 고치기 열 때 카드 사본, 취소하면 되돌림(card-cancel), 각 줄 오른쪽에 × 지우기(card-row-del, 저장을 눌러야 반영, 고친 내용은 유지). 저장 때 빈 줄은 전처럼 빠짐. 브라우저 확인. sw v19.
- 사용자: 빈 줄만 남아 있어도 안내가 나오게. cr() 로 보기(돌봄 카드·링크 읽기 전용·PDF)에서 두 칸 모두 빈 줄을 빼서, 빈 줄만 있으면 "아직 비어 있어요" / PDF "적힌 약이 없어요". 고치기 칸에는 빈 줄 그대로. 예전에 저장된 빈 줄이 있어도 안내가 나옴. sw v20.
- 사용자: 새 v3(곁에 프로토타입 v3.html, docs/team/곁에 프로토타입 v3_new.html 로 보관) 반영 — v3_2 는 중단. 바뀐 것: 쉼 날씨를 "종이 오림" 단색 도형으로 새로 그림(wxVars·wxScene, 해 겹·궤도·반짝이·구름 3종·비 동그라미·물결), 카드·팝업·작은 칸 그림(paperScene·paperTile·wxTile), vMindPop·vRestPop·vMind·vHome·vKidHome, 설정에 시연 메뉴 버튼(데모 전용), Noto Serif 제거. 3방향 병합(base v3_1, ours, theirs v3) 충돌 3곳(글꼴 링크 비움, 새 날씨 CSS 뒤에 우리 CSS, 시연 메뉴+이 폰만 빼기 문구). 새 v3에서 바뀐 화면 함수는 vFamily(일부러 둔 문구) 말고 원문 그대로. 데모·실사용 오류 0, 외부 요청 0. sw v21.
- 사용자: 새 파일 v3 (1) 반영(docs/team/곁에 프로토타입 v3_4.html 로 보관). 바뀐 것: 다음 일정 카드가 탁상 달력 모양(nextc 링·넘김), 다 끝냈을 때 카드(allDoneCard), 누가 오는지 줄 그림(wl-fam), 카톡 버튼 아이콘·폭, 시연 예시 가족 이름(영주·지훈·지철 등), vOnboard·vHome·vJoin·vFamEdit·vFamily·vKidHome·vKidFam·vSheet·render 다듬기. 3방향 병합(base v3_new) 충돌 4곳: 할 일 넣기 누구 일 버튼은 사용자 요청판 유지, 새 CSS 뒤 우리 CSS, 시연 문구는 새 이름+실사용 연결 유지. 화면 함수는 원문과 같고 다른 곳은 서버 연결용(가입 화면 이전 방 가림·옮기기 상자, 처음부터 다시 시작 문구, 설치·알림 안내 덮개, 핸들러 DB 호출). 이어서 달력: 일정 점이 고른 날 네모 아래 테두리에 붙던 것 → 숫자 동그라미와 점을 한 덩어리로 칸 가운데(점이 네모 안 5px 위). 데모 오류 0. sw v22.
- 2026-11-16 사용자: 초대 코드 문제 해결을 위해 '초대 코드가 있어요' 버튼 추가. 원인: v3 이식(09dcd8e) 때 첫 화면(vOnboard 0단계)에서 실사용 전용 '초대 코드가 있어요'(join-code-open)가 빠져, 코드 입력 화면(vJoinCode)은 남았는데 들어갈 길이 없었음. 아이폰 홈 화면 앱은 사파리의 링크 코드를 못 받아 가입할 방법이 없었을 것(안드로이드는 받아 둔 코드로 자동 진입). 이전과 같은 모양으로 '예전에 쓰던 가족방이 있어요' 아래에 되살림(?demo 에는 없음). 브라우저: 버튼 → 초대 코드 넣기 화면 → 뒤로 → 첫 화면 확인. 실기기 아이폰 확인 대기. sw v23.
- 2026-11-16 점검(사용자 요청): 버튼 없는 동작·화면을 index.html 전체에서 대조. 서버는 있는데 길이 없는 것 — 도와주세요, 마음 말하기(mind_tell, 팀원 v3 원문에도 버튼 없음), 알림 켜기/끄기, 가족 내보내기·주 간병인 넘기기·역할, 돌봄 카드 링크(card-share), 캘린더 구독(이미 만든 주소를 끌 길도 없음), 무소식 시각·먼저 전화 가족(기본 11:00·먼저 들어온 가족), 할 일 시간 직접 정하기, 돕는 분 초대. 문제: 예전 vPushRow 로 알림을 끈 폰은 S.pushOff 가 저장돼 다시 묻지도 되살리지도 않음(켤 곳 없음), 개인정보처리방침 링크 없음.
- 2026-11-16 사용자: 시안(알림 A·B·C, 개인정보 A·B·C) 중 알림 B + 개인정보 B 선택. vPushSeg(): 글자 크기 아래 '알림' 두 칸(받기/끄기, 상태·막힌 이유 빨간 글씨). 받기 = 물어볼 수 있으면 push-on, 막혔으면(폰 설정 차단·아이폰 미설치·미지원) 새 push-ask-open → 기존 알림 받기 안내. 끄기 = 기존 push-off. PRIVACY_ROW: 주 간병인은 '사용법 다시 보기' 아래, 가족은 '엄마 폰 다시 연결' 아래 같은 목록에 a href=/privacy.html(같은 창, 페이지의 '곁에로 돌아가기'로 복귀). 둘 다 실사용만(?demo 그대로). 브라우저: 켜짐·꺼짐·폰 설정 차단 세 상태 글자·버튼 연결, 받기 → 안내 화면 확인. 동의 화면 링크(시안 C)는 미선택 — todo 파일럿 전 필수 항목 유지. sw v24.
- 2026-11-16 사용자: 개인정보처리방침(privacy.html §8 문의) 진행 팀 빈칸 → 'Aigo · 고려대학교 세종캠퍼스'(사용자 "일단" — 임시). 담당자·삭제 기한 2곳·시행일은 아직 빈칸. Claude Docs 동의서 초안 탭은 그대로.
- 2026-11-16 사용자: 무소식 1단계 저녁 6시, 2단계 밤 10시, 주 간병인에게도 알림(1단계 "오늘 마음 날씨를 남겨 주실래요?", 2단계 "아직 마음 날씨를 안 남겨 주셨어요. 간병인 분의 마음을 알고 싶어요." — 띄어쓰기만 앱 말투로, 제목 "오늘 마음 날씨"). 문서 먼저: ADR-017(ADR-012 시각·"엄마 재촉 안 함" 대체), brd·permissions 알림 표, design 예약 표, agent-notes, test. 0026 적용: rooms.no_news_at 기본·기존 10개 방 모두 18:00, set_no_news_at 06:00~21:00, push_no_news 2단계 기준 22:00, cron no-news-second `0 13 * * *`(=KST 22). send-push: nonews.first = '먼저 전화' 가족 1명 + 주 간병인, nonews.second = 가족 전원 + 주 간병인, forMember() 로 주 간병인만 다른 문구(tag nonews-me:날짜), 가족 문구 '오후 2시' → '밤 10시'. 배포 뒤 preview 호출로 받는 사람·문구 확인(발송 없음). 앱 화면 변경 없음(무소식 팝업은 ?demo 전용).
- 2026-11-16 사용자: 주 간병인 무소식 알림을 가족보다 30분씩 먼저. 0027: push_no_news 단계 3(가족방 시각 −30분, 기본 17:30 → 'nonews.me1')·4(21:30 → 'nonews.me2') 추가, cron no-news-me1 */5(15분 창)·no-news-me2 `30 12 * * *`(=KST 21:30). send-push: nonews.first/second 는 다시 가족만, nonews.me1/me2 → 주 간병인(문구 그대로), forMember 제거. 그사이 마음 날씨를 남기면 뒤 알림은 안 감. 배포 뒤 preview 4종 받는 사람·문구 확인. 문서: ADR-017 추가 줄, brd·permissions·design·agent-notes·test. (질문 답: "엄마에게 재촉 푸시는 보내지 않는다"는 11-05 ADR-012 결과 줄에 의논 없이 적힌 문장이었음 — ADR-017에 적음)
- (2026-11-16) 사용자: 바뀐 앱에 맞춰 관리자(운영자) 페이지 시안 다시. docs/admin-mock/mock.html → admin-{a,b,c,d}.png (11-06 시안 5장을 대체). 바뀐 점: 오늘 기분 → 오늘 마음 날씨(공유/나만), 도와주세요 칸 제외(앱 화면에서 빠짐), 할 일 완료·간병일지·알림 꺼진 폰·구성원별 알림 상태(구독 없음/끊김/켬) 추가, 역할은 주 간병인·가족만(주 관리자·간병인·일일 도우미 제거), 무소식 17:30 본인·18:00 1차·21:30·22:00 2차, 예약 작업 목록 갱신, 쓰기는 재연결 숫자·내보내기·무소식 시각만(확인 창+기록), 이름은 가명 기본·상세에서 실명 보기(기록). v3 토큰(navy #283149, bg #F2EEE8, Pretendard). 선택 대기, admin-design.md 빈칸 9개도 그대로.
- 운영자 페이지 시안 선택: A(PC 점검판). admin-design.md 맨 위에 기준 기록, todo 에 결정·허가·착수 순서.
- 2026-11-16 사용자: 운영자 페이지 "그 방식으로 진행해줘"(999999 입구 + 별도 주소 운영자 로그인). 0028 적용: ops_users·ops_access_log·is_ops·ops_whoami·ops_dashboard·ops_room_names(모두 definer·기록), cron ops-log-cleanup(19:10 UTC=KST 04:10, 90일). 처음 0026 으로 만들었다가 다른 세션의 0026 과 번호가 겹쳐 dbtool 이 '이미 적용'으로 건너뜀 → 0028 로 바꿔 적용. ops_dashboard 가 stable 이라 기록 insert 거부 → volatile. _shared code6 가 999999 를 다시 뽑게(invite-issue·relink 재배포). index.html relink-go 에 999999 → confirm → /admin.html, sw v25 는 /admin 을 가로채지 않음(앱 캐시 덮어쓰기 방지). admin.html: 시안 A 점검판, sessionStorage 로그인(storageKey gyeotae-ops), noindex. 확인: 로그인 없음 401, 익명 계정 403 not_ops·{ops:false}·테이블 0행, 임시 운영자 SQL 결과 정상(임시 행·기록·검사용 익명 계정 삭제), 헤드리스로 로그인·점검판 렌더. 운영자 계정은 아직 0명 — 사용자가 등록.
- 2026-11-16 운영자 로그인이 늘 '맞지 않아요'로 실패: admin.html login() 이 render()(입력칸을 새로 그려 비움) 뒤에 칸 값을 읽어 빈 이메일·비밀번호를 보냄. 값을 먼저 읽고, 실패해도 이메일은 남게 고침. (가상 시험 때는 로그인 함수를 가짜로 바꿔 못 잡음) 운영자 계정 aigo@example.com 을 ops_users 'Aigo' 로 등록.
