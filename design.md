# design.md — Application Design

> cps.md의 솔루션을 시스템으로 번역. 「곁에 1차 구현 설계도」(2026-11-03)를 바탕으로 brd 결정(파일럿 중심, 문자 제외, 카드 공유 유지, 재시작=연결 끊기)을 반영했다.

## 1. 기술 스택

| 영역 | 선택 | 이유 |
|---|---|---|
| 프론트 | 프로토타입 단일 HTML + 바닐라 JS (`index.html`) 유지 → PWA | 화면을 그대로 쓰는 게 1차 원칙. 프레임워크 이전은 범위 밖 |
| PWA | `manifest.webmanifest`, `sw.js`, 아이콘 192·512·마스커블 512·iOS 180 | 홈 화면 설치, 푸시 수신 |
| 호스팅 | Vercel (정적) | 무료, GitHub 연동 |
| 백엔드 | Supabase: Auth(익명), Postgres+RLS, Realtime, Edge Functions, pg_cron+pg_net, 서울 리전 | 무료 범위, 서버 코드 최소 |
| 푸시 | Web Push (VAPID) + `web-push` 라이브러리 (Edge Function) | 앱 꺼져도 알림 |
| 브라우저 API | SpeechRecognition(말로 남기기), Web Share(초대), Notification, `tel:` | 프로토타입이 이미 사용 |
| 제외 | SMS(솔라피), 카카오 로그인 | 2차 이후 |
| 저장소 | Supabase Storage 비공개 버킷 `voices`(목소리 녹음만, 1분·90일, 2026-11-17 ADR-020) | MediaRecorder 로 녹음(안드로이드 webm/opus, 아이폰 mp4/aac) |

기본 플랫폼: 안드로이드(크롬·삼성 인터넷). 아이폰(사파리 16.4+)은 홈 화면 설치 후에만 푸시·로그인 유지.

### 코드 구조 (제안)
```
/                    index.html (프로토타입 → 실사용 기본)
/manifest.webmanifest
/sw.js               푸시 수신·클릭 처리, 오프라인 셸
/privacy.html        개인정보처리방침
/js/supabase.js      클라이언트 초기화, 세션(익명)
/js/db.js            테이블 읽기·쓰기 (S 상태 ↔ 서버)
/js/push.js          알림 받기, 구독 저장
/supabase/migrations/*.sql
/supabase/functions/send-push/
/supabase/functions/invite-accept/     초대 코드 확인·멤버 생성
/supabase/functions/relink/            6자리 발급·확인
/icons/
```
프로토타입의 상태 객체 `S`와 렌더 함수는 유지하고, `S`를 읽고 쓰는 지점만 `db.js`로 간다. `DEMO`는 `?demo`일 때만 true, `DEFAULT_MODE='live'`.
**`index.html`은 유일한 UI 파일로 남는다.** 따로 두는 파일은 서버 연결 모듈(`js/`), 정적 페이지(`privacy.html`), 서비스 워커뿐이다. "단일 HTML 유지"는 이 뜻이다.

## 2. 데이터 모델

모든 테이블에 `room_id uuid`, `created_at timestamptz default now()`. PK는 `id uuid default gen_random_uuid()`.

| 테이블 | 주요 칸 | 프로토타입 대응 | 비고 |
|---|---|---|---|
| `rooms` | patient_name, patient_rel, needs text[], grade (`1~2등급`/`3~5등급`/`인지지원등급`/`아직 없어요`/`잘 몰라요` — 프로토타입 5값 그대로, `elig()`가 씀), rest_used int, **no_news_at time (KST, 기본 11:00)**, created_by | pt, pRel, needs, grade, restUsed, noNewsAt | 가족방. no_news_at은 2-7 무소식 1단계 시각: 주 간병인은 가족 탭 연락처 관리에서(06:00~13:00), 운영팀은 대시보드에서 바꾼다 (ADR-012) |
| `members` | user_id (auth.uid), name, rel, phone, role (`primary` 주 간병인 / `admin` 주 관리자 / `family` 가족 / `helper` 간병인 / `daily` 일일 도우미), **expires_at** (daily 만료), app_less bool, sos_first bool, consent_at, last_seen_at | me, FAM, sosFirst, consent, S.role | 역할 5개(0018, 2026-11-05). 주 간병인은 방에 한 명(부분 유니크). 역할별 권한은 `permissions.md` |
| `invites` | code, role (`admin`/`family`/`helper`/`daily`), expires_at, used_at, created_by | ?join= | 1회용·기한제. R2: 가족 초대는 `admin`으로 발급(invite-issue), 체크 제약에 admin 포함(0023) |
| `minds` | member_id, day date(KST), v numeric(0~1), note, share bool, created_at | S.minds(d,v,at,note,share), S.mindShare | R2(0023). 하루 1행 unique(room_id, day) → upsert. primary만 insert/update, 구성원 select. 화면은 **`minds_shared` 뷰(security_invoker)** 로 읽어 share=false 한 마디를 가린다(가족은 share=false 날의 값도 화면에서 숨김). 트리거 minds_push → share+note 있을 때만 'minds.insert' 푸시. (2026-11-25 0038: photo_path 칸·뷰에서 share 로 가림·사진이 새로 붙으면 'minds.photo' 알림(중복 열쇠에 파일 이름)·Storage photos 버킷·90일 정리 — photo-design.md) |
| `patient_profiles` (0039) | room_id(PK), birth date, sex, blood, hw, grade, dx, allergy, hosp, ins, note, photo_path, consent_at, consent_by, updated_at, updated_by | S.ptInfo(+consent·by·at) | 돌봄 카드 '프로필'. select 같은 방, insert·update can_edit, delete 없음. 건강 칸(dx·allergy·blood)은 consent_at 있어야 저장(check). 사진 photos/<room>/profile/. 실시간 채널 포함. ADR-023 |
| `relink_codes` | code char(6), expires_at (10분), used_at, created_by, **member_id**(2026-11-17, 어느 자리로 잇는지 — 비면 주 간병인) | relink | 1회용. member_id 가 있는 숫자는 운영자 페이지에서만 만든다 |
| `moods` | kind (`ok`/`hard`), sent_at, member_id | pick, pickAt, news | 주 간병인만 insert. "보낸 소식" 목록 = moods ∪ sos (프로토타입은 도와주세요도 news에 넣음) |
| `sos` | started_at, acked_by, acked_at, no_response bool, ended_at | sos, sosAck, sosAckBy | 주 간병인만 insert |
| `tasks` | label, time_desc, repeat (`none`/`daily`/`weekday`/`dow`), dow int[], **date date**, alarm_at time, self bool, ask_status (`none`/`asked`/`taken`), ask_by, **ended bool**, created_by | tasks(l,s,r,date,alarm,self,ask) | taskIdx 대신 uuid. date·ended로 달력 |
| `task_done` | task_id, done_date, done_at, by | done | |
| `slots` | dow int, part (`am`/`pm`/…), label, assignee (nullable), done_day date, task_id (nullable) | slots(d,t,w,who,doneDay,taskIdx) | 맡기는 assignee IS NULL일 때만 update |
| `care_card` | meds jsonb, routine, when_anxious, likes, avoid, contacts jsonb, updated_by, updated_at | card | room당 1행. 모양(2-4): meds = `{items:[[약,시간]], note:'보관 위치'}`, routine = `[[시간,할 일]]` JSON 문자열, contacts = `[[이름,번호]]` |
| `care_card_links` | code, expires_at, created_by | cardShare | 읽기 전용 공유. RLS 예외 |
| `calendar_feeds` | code(24자), created_by, revoked_at, last_fetched_at, fetch_count | S.calFeed | 캘린더 구독 주소(밀어내기, 2026-11-06). 가족방당 유효 1개. 코드 테이블 취급(정책 없음, Edge만) |
| `task_reads` | task_id, member_id(읽은 가족), read_at · PK(task_id, member_id) | S.tasks[i].reads(가족 이름 배열, 부탁 중일 때만) | 0037 (2026-11-20 포스터 시안). select 같은 방 전원, insert 본인 행만, 고치기·지우기 정책 없음. tasks.ask_status 가 asked·none 으로 바뀌면 트리거 task_reads_reset 이 그 할 일 행을 지움. realtime 채널 포함, 알림 없음 |
| `care_notes` | member_id, body(≤500, 목소리만 있으면 비어도 됨), created_at, **voice_path, voice_sec**(0034) | S.notes(id, who, text, at, mine) | 특이사항(0024, 2026-11-14). 가족방 전원 select, can_edit insert, 본인 delete. 최근 60건 읽음. realtime 채널 포함, 푸시 없음 |
| `cheers` | body(목소리만 있으면 비어도 됨), from_member, read_at, **voice_path, voice_sec**(0034) | cheers | 말로 남기기는 클라이언트 음성 인식 → body |
| `rest_requests` | date, kind, steps_done jsonb (4단계·완료자), org_memo, assignee | rest, restReq | |
| `push_subscriptions` | member_id, endpoint, p256dh, auth, user_agent, dead_at | (새로) | endpoint 유니크(기기당 1행). 폰이 방에서 빠질 때(처음부터 다시 시작·가족방 옮기기) 그 구성원의 행을 지운다 — 남기면 같은 폰이 다음 방에서 저장할 때 endpoint 충돌이 옛 방 행 수정이 되어 RLS에 막힌다(2026-11-10). 다음 방에서 앱을 열면 Push.sync가 다시 저장. 2026-11-10: 앱이 앞으로 올 때(visibilitychange·pageshow)마다 Push.resync — 5분에 한 번, 직전 실패면 바로. 가족 화면 '알림' 줄의 끄기는 폰 구독 해제 + 이 구성원 행 삭제(`removePushSubscriptions`), 켜기는 Push.enable. 직접 끈 폰(`S.pushOff`, 폰 저장)은 묻지도 되살리지도 않는다 |
| `members.last_seen_at` | (있던 칸) | 2026-11-10 | 앱이 서버와 연결될 때마다(DB.start) 자기 행에 now()를 쓴다(members_update_self). 운영자가 "이 폰이 언제 앱을 열었나"를 봐서 알림·흔적 문제를 가린다 |
| `notification_log` | to_member, kind, result, sent_at, dedupe_key unique | (새로) | 중복 방지 |

### 꼭 지킬 규칙
- 할 일–당번 연결은 `slots.task_id`(uuid). 할 일 삭제 시 `ON DELETE SET NULL`.
- 당번 맡기: `UPDATE slots SET assignee=$me WHERE id=$id AND assignee IS NULL` → 영향 행 0이면 실패 안내.
- 초대·재연결·카드 링크: 코드 **발급과 확인 모두** Edge Function(service_role)에서(예외: 운영자 페이지의 재연결 숫자 발급은 `ops_relink_issue` — 확인은 그대로 relink Edge Function). `invites`·`relink_codes`·`care_card_links`는 RLS만 켜고 anon 정책 없음 → 클라이언트는 읽기·쓰기 불가. 초대 발급 권한(주 간병인=가족·도우미, 가족·도우미=도우미만)은 `invite-issue`가 호출자의 `members.role`로 검사한다.
- **"오늘"은 저장이 아니라 조회로 정한다.** `date`·`alarm_at`·`done_date`는 KST 벽시계 값이고, 오늘 기분·오늘 할 일·오늘 한 일은 `(now() at time zone 'Asia/Seoul')::date`와 비교해 읽는다. 그래서 날짜 바뀜 cron이 없어도 자정이 지나면 기분이 비고 "오늘만" 할 일이 사라진다. cron(2-3)은 `ended` 표시·지난 당번 정리·1/1 `rest_used=0`만 맡는다. 클라이언트 rollDay는 쓰지 않는다.
- "처음부터 다시 시작" = 이 폰의 세션 삭제 + 로컬 상태 초기화. `members` 행은 남고 `user_id`만 끊긴다. **rooms/기록 삭제 없음.** 주 간병인은 재연결(2-8)로, 2-8 전에는 팀이 SQL로 복구(§5). 가족·도우미는 새 초대 링크로 다시 들어온다(초대는 1회용). 확인 창에 "기록은 남고 이 폰만 빠져요"를 적는다.
- `members` 정책은 `members`를 다시 조회하면 재귀 오류가 나므로, 멤버십은 `security definer` 함수 `my_room_ids()`로 읽는다(아래). 만료된 일일 도우미(`expires_at` 지남)는 구성원이 아니다.
- **같은 가족방 안에서 구성원 이름은 하나뿐**(0020, 유니크 인덱스 `(room_id, lower(trim(name)))`). 화면이 사람을 이름으로 찾기 때문. 초대 가입은 겹치면 거부하지 않고 구분을 붙여 들여보낸다(관계가 다르면 '지수(딸)', 같으면 '지수(2)'…; 응답 name·renamed, 2026-11-10). 번호만 가족 추가는 "구분을 붙여 주세요" 안내. 다른 방과는 무관.
- **폰 하나에 가족방 하나, 초대 링크가 먼저**(ADR-014, 2026-11-10): `?join=`이나 보관된 초대 코드가 있으면 폰에 남은 가족방보다 먼저 가입 화면으로 간다(옛 방 이름은 보여 주지 않고, ‘지금 쓰는 가족방으로 돌아가기’로 남을 수 있다 — 보관 코드도 지움). `invite-accept`는 이 폰이 다른 방의 살아 있는 구성원이면 `{ ask_move, current }`로 되묻고, `move:true`면 ADR-008 규칙으로 예전 방에서 뺀 뒤(주 간병인 행은 user_id만 비움, 나머지는 행 삭제·기록이 참조하면 user_id만 비움) 같은 익명 계정으로 들여보낸다(응답 `moved`). 폰은 옮긴 뒤 예전 방 화면·기록을 비우고 새 방 스냅샷을 받는다.
- **역할별 권한(0018)**: 편집(만들기·고치기·지우기)은 `can_edit(room_id)` = 주 간병인·주 관리자·가족. 간병인·일일 도우미는 보기 + 했어요·맡기·다녀왔어요·확인했어요·안부만. 관리(초대·연락처·알림 시각·역할·넘기기·내보내기)는 `my_primary_room()` = 주 간병인·주 관리자. 구성원 목록은 `room_members()`로 읽어 간병인·일일 도우미에게는 주 간병인 번호만 보인다. 표는 `permissions.md`.

### RLS (1차)
```sql
-- 멤버십 조회 함수 (members 정책이 members를 보면 재귀 → security definer로 우회)
create function my_room_ids() returns setof uuid language sql security definer stable as $$
  select room_id from members where user_id = auth.uid()
$$;
create function my_role(p_room uuid) returns text language sql security definer stable as $$
  select role from members where user_id = auth.uid() and room_id = p_room
$$;

-- 1) 첫 행 만들기: 아직 멤버가 아닌 익명 사용자도 자기 가족방·자기 멤버 행은 만들 수 있다
create policy rooms_insert on rooms for insert with check (created_by = auth.uid());
create policy members_insert_self on members for insert with check (user_id = auth.uid());
-- (앱 없는 가족 번호·초대 가입은 Edge Function이 service_role로 insert)

-- 2) 공통: 같은 가족방 구성원만 읽고 고친다 (앱 테이블 전부: rooms, members, moods, sos, tasks,
--    task_done, slots, care_card, cheers, rest_requests, push_subscriptions, notification_log)
create policy room_member_select on <table> for select using (room_id = any(select my_room_ids()));
create policy room_member_update on <table> for update using (room_id = any(select my_room_ids()));
create policy room_member_delete on <table> for delete using (room_id = any(select my_room_ids()));
-- rooms는 room_id 대신 id (select 는 created_by = auth.uid() 도 허용 — 첫 가족방 생성 직후).
-- members: select 는 본인 행(user_id = auth.uid()) 도 허용. update 는 본인 행만,
--   단 with check (user_id = auth.uid() or user_id is null) — 연결 끊기(user_id 비우기)를 허용해야 한다 (0010).
--   delete 는 본인 행이고 role <> 'primary' 일 때만 (0009) — 주 간병인 행은 연결만 끊고 재연결로 복구.

-- 3) insert: moods·sos 제외한 앱 테이블은 구성원이면 가능
create policy room_member_insert on <table> for insert with check (room_id = any(select my_room_ids()));
-- moods·sos는 이 정책을 만들지 않고 아래 하나만 둔다 (permissive 정책은 OR라, 둘 다 있으면 제한이 사라진다)
create policy primary_insert on moods for insert with check (my_role(room_id) = 'primary');
create policy primary_insert on sos   for insert with check (my_role(room_id) = 'primary');

-- 4) 코드 테이블 invites·relink_codes·care_card_links: RLS 켜고 정책 없음 → anon 접근 불가.
--    발급·확인은 Edge Function(service_role)만.
-- 5) 주 간병인의 가족 연락처 관리(0008): members 정책은 그대로(본인 행만) 두고
--    security definer 함수 set_member_phone / set_sos_first / add_app_less_member 로만 연다.
--    호출자가 그 방의 primary 인지 my_primary_room() 으로 검사. 이름·역할·동의·user_id 는 못 바꾼다.
```

## 3. UI/UX 구조

화면은 프로토타입 그대로. 아래는 데이터 출처와 새 화면만 적는다.

| 화면 | 보는 사람 | 1차 변경 |
|---|---|---|
| 시작·온보딩 | 주 간병인 | rooms+members insert. "가족은 링크를 누르면 바로 들어와요" 문구 수정. 동의 문구 수정(문자·방 삭제 제거) |
| 오늘 탭 | 주 간병인 | moods insert→푸시, tasks realtime. 할 일 넣기 시간: 아침·점심·저녁(TIME_AT) 또는 **시간 정하기**(`<input type=time>`, S.draftAt HH:MM → time_desc "오후 3시 30분", alarm_at 그 시각). 약 알림 cron 은 alarm_at 이면 어느 시각이든 보낸다 |
| 쉼 탭 | 주 간병인 | rest_requests realtime. R2: 첫 화면은 마음 날씨(minds upsert, '보여 주기' 토글 = share), 쉬는 날 신청은 그 아래 |
| 돌봄 카드 탭 | 주 간병인·가족 | care_card. **2026-11-20: 오른쪽 위 ⬇ = 사진 저장 시트(미리보기 → 사진으로 저장 / 카톡 등으로 보내기, 폰 세로형 PNG, cardImage). PDF 저장·링크 만들기는 화면에서 뺌(card-share 함수·이미 보낸 링크는 기한까지 그대로).** R2: 하단 '돌봄 카드 저장하기' = 폰에서 캔버스로 한 장 이미지(`cardImage()`) → 'cardsave' 시트(미리보기·앨범에 저장·다른 앱으로). 앨범 저장은 안드로이드 `a[download]`, 아이폰은 `navigator.share({files})` 공유 창의 '이미지 저장'. 공유 링크는 작은 글자 '링크로 보내기 ›' |
| 가족 탭 | 주 간병인 | members 읽기, 초대는 `invite-issue` 호출(가족·도우미). "설치하지 않아도" 문구 수정. 다시 시작 = 연결만 끊음 명시 |
| 달력 시트 | 모두 | tasks(date)·rest·slots 모아 표시 (파일럿 중) |
| 도와주세요 | 주 간병인 | sos insert → 서버 응답 후 성공. **전화 버튼(가족·119)은 즉시 표시.** 가족 없으면 119+초대 안내 |
| 약 알림 | 주 간병인 | 푸시 클릭 → 화면. "10분 뒤" 처리 미결 |
| 가족 화면 (R2: 주 간병인과 **같은 4탭**, `FAMV()` 분기) | 가족(admin) | 오늘: "안녕하세요, 이름 님 / 주 간병인 님 오늘 할 일이에요", 마음 날씨 띠(공유된 날만), '나' 칩은 주 간병인 이름, **부탁하기 없음**, 부탁한 일에 '내가 할게요'(takeTask), 도와주세요 오면 맨 위 카드(확인했어요·전화). 쉼: 읽기 전용 마음 날씨 + '안부 남기기' + 대신 신청(쉼 신청 4단계). 돌봄 카드: 같음. 가족: 연락처·역할 관리(모든 가족, 역할 버튼은 [가족][주 간병인 넘기기][내보내기]), **보낸 안부**(읽음 표시)+안부 쓰기, 돕는 분 초대 없음, 알림 줄, 처음부터 다시 시작. 옛 자녀 화면 vChild 는 `?demo` 전용 |
| 초대 링크 가입 | 가족·돌봄 도우미 | 설치 후에만 가입. invite-accept 호출 |
| 돌봄 카드 공유 화면 | 링크 받은 사람 | `?card=코드` 읽기 전용 (파일럿 중) |
| 가족방 다시 연결 | 주 간병인 | relink 확인 |
| **설치 안내** (새) | 모두 | 안드로이드·아이폰 홈 화면 추가, 홈 앱에서 다시 열기 |
| **알림 받기** (새) | 모두 | 권한 요청, 거부 시 다시 켜는 법 |
| **도와주세요 실패** (새) | 주 간병인 | 전달 실패 안내 + 이미 보이는 전화 버튼 |
| **개인정보처리방침** (새) | 모두 | `/privacy.html` |

### 핵심 흐름: 도와주세요
```
누름 → sos insert (전화 버튼은 이 시점에 이미 표시)
  ├─ 실패 → 실패 화면 (전화 버튼 유지)
  └─ 성공 → send-push(가족·돌봄 도우미 전원) → 대기 화면
       ├─ 가족 ack (3분 내) → 엄마 화면 "확인했어요" (realtime)
       └─ 서버 cron(1분) 3분 경과·미ack → sos.no_response=true → 엄마 화면 "직접 전화" 강조
  → 엄마 "괜찮아졌어요" → ended_at
가족 0명이면: push 없이 "위급하면 119" + 가족 초대 안내
```

### 들어오는 흐름
- 주 간병인: 링크 → 홈 화면 추가 → 홈 앱에서 열기 → 온보딩(rooms 생성) → 알림 받기 → 가족 초대.
- 가족·돌봄 도우미: 카톡 링크 `?join=코드` → (카톡 안이면 "인터넷 앱으로 열기") → 설치 안내 화면에 **초대 코드 6자리를 크게 표시**("설치한 뒤 홈 화면의 곁에를 열고 이 숫자를 넣어요") → 홈 화면 추가 → 홈 앱 첫 화면 "초대받으셨나요?"에 코드 입력 → 가입 → 알림 받기. 아이폰은 사파리 탭과 홈 앱의 저장소가 달라 **코드를 사람이 옮기는 것이 유일하게 확실한 길**이다. 안드로이드는 보너스로 localStorage에 코드를 적어 두고 홈 앱이 읽으면 자동 입력한다(실패해도 수동 입력이 남는다). 초대 코드는 숫자 6자리, 기한 24시간, 1회용.
- 어르신 폰 교체: 가족 화면 "엄마 폰 다시 연결" → 6자리(10분) → 엄마 폰 첫 화면 입력.

## 4. API / 서버 함수 / 예약 작업

### Edge Functions
| 함수 | 입력 | 동작 | 호출자 |
|---|---|---|---|
| `send-push` | event (`sos.insert`/`sos.ack`/`moods.insert`/`tasks.asked`/`tasks.taken`/`members.insert`), room_id, record (`preview:true`면 문구만 반환) | 받는 사람 규칙(즉시 알림 표) + 문구 생성(호칭은 앱 화면과 같은 규칙: rooms.patient_rel 남편→'엄마', 아내→'아빠', 그 밖→'이름 님'; 받침 이/가) → push_subscriptions 조회 → web-push → notification_log(dedupe_key = event:record.id:member) → 404/410은 dead_at | **DB 트리거(pg_net)만.** verify_jwt 끔, 대신 `x-push-secret` 헤더가 Vault `push_hook_secret`과 같아야 통과. 트리거 함수 `notify_push()`는 security definer로 Vault를 읽는다. 알림 본문에 건강정보는 담지 않는다 |
| `invite-issue` | role (`family`/`helper`) | 호출자 JWT로 `members.role` 확인: primary는 둘 다, family·helper는 helper만 → invites insert(6자리, 24시간) → 코드·링크 반환 | 가족 탭 / 가족 화면 |
| `invite-accept` | code, name, rel, phone, consent | invites 확인(미사용·미만료) → members insert(service_role) → used_at → 주 간병인 푸시 | 가입 화면(홈 앱) |
| `relink` | action=`issue` / `verify`, code | issue: 6자리 생성(10분). verify: 확인 → 해당 room의 primary member.user_id를 새 uid로 교체 → used_at | 가족 화면 / 엄마 첫 화면 |
| `card-share` | action=`issue` / `read`, code | issue: 링크 코드+기한. read: care_card 읽기 전용 반환 | 돌봄 카드 탭 / `?card=` (파일럿 중) |
| `calendar-feed` | POST action=`status`/`issue`/`revoke` (구성원·편집 역할) / GET `/<code>.ics` (코드만, verify_jwt 끔) | 가족방 구독 주소. .ics는 날짜 있는 할 일·이번 주 당번·확정 쉬는 날을 "[곁에] 할 일/당번/쉬는 날" 하루 종일 일정으로(지난 60일부터). 반복 할 일·본인 약 제외 | 달력 시트 "다른 캘린더에서 보기" |

### 즉시 알림 (DB insert/update → pg_net → send-push)
| 일 | 받는 사람 | 시기 |
|---|---|---|
| sos insert | family+helper 전원 | 시작 전 |
| sos.acked_by set | primary | 시작 전 |
| moods insert, tasks.ask_status=asked | family+helper | 시작 전 |
| tasks.ask_status=taken | primary | 시작 전 |
| members insert | primary | 시작 전 |
| slots.done_day set, cheers insert | primary | 파일럿 중 |
| rest_requests 단계 완료·확정 | primary + family | 파일럿 중 |
| minds insert/update (share=true·note 있음) | admin(가족) 전원 | R2 (2026-11-14) |

R2(2026-11-14) 뒤 역할은 primary·admin 둘이라 위 표의 family+helper 는 admin 전원으로 읽는다.

### 예약 작업 (pg_cron, UTC = KST−9)
| 작업 | KST | cron | 시기 |
|---|---|---|---|
| 도와주세요 무응답 | 누른 뒤 3분 | `* * * * *` (1분) | 시작 전 |
| 약·할 일 알림 | 5분마다 | `*/5 * * * *` | 파일럿 중 |
| 무소식 주 간병인 1 `push_no_news(3)` → 'nonews.me1' 주 간병인 "오늘 마음 날씨를 남겨 주실래요?" | 가족방 시각 −30분, 기본 17:30 | `*/5 * * * *` (15분 창) | 2026-11-16 |
| 무소식 1단계 (오늘 minds·moods·sos 없으면 '먼저 전화' 가족 1명) | 가족방 시각 `rooms.no_news_at`, 기본 18:00 (2026-11-16) | `*/5 * * * *` (15분 창, 하루 1회 dedupe) | 파일럿 중 |
| 무소식 주 간병인 2 `push_no_news(4)` → 'nonews.me2' 주 간병인 "아직 마음 날씨를 안 남겨 주셨어요…" | 매일 21:30 | `30 12 * * *` | 2026-11-16 |
| 무소식 2단계 (가족 모두. 1단계 시각이 22:00 이후면 건너뜀) | 매일 22:00 | `0 13 * * *` | 파일럿 중 |
| 일일 도우미 기간 알림 `push_daily_expiry()` (0021): 하루 전 = 전날 18:00, 1시간 전 = 22:59. 본인 + 주 간병인·주 관리자, 단계별 1회(dedupe) | 전날 18:00 · 22:59 | `*/5 * * * *` (15분 창) | 파일럿 중 (2026-11-10) |
| 날짜 바뀜 (지난 할 일 `ended`, 지난 당번·쉼 정리, 1/1 rest_used=0. 기분 비우기·오늘만 할 일은 조회 규칙으로 이미 해결) | 매일 00:00 | `0 15 * * *` | 파일럿 중 |

cron SQL의 날짜 비교는 전부 `(now() at time zone 'Asia/Seoul')::date` / `::time` 기준. 저장된 `date`·`alarm_at`은 KST 벽시계 값.
| 정리 (90일 지난 로그, dead 구독, 만료 코드) | 매일 04:00 | `0 19 * * *` | 파일럿 중 |
| 목소리 정리 `voice_cleanup()` → Edge `voice-cleanup`: 90일 지난 녹음 파일을 Storage API 로 지우고 voice_path 비움(글·행은 남김) | 매일 04:20 | `20 19 * * *` | 2026-11-17 |

### 클라이언트 ↔ DB (supabase-js)
- 읽기: 로그인 직후 room 전체 스냅샷 1회 → `S`에 채움(서버 행 → 프로토타입 배열, 인덱스는 화면 전용) → realtime 구독은 **테이블당 채널 1개**(`room:{room_id}:{table}`). 한 채널에 바인딩을 여러 개 묶으면 이벤트가 오지 않는다. 구독 전 `sb.realtime.setAuth(세션 토큰)` 필수. 변경 이벤트는 300ms 디바운스 후 스냅샷 재로드. 모든 앱 테이블은 `replica identity full`(0006) — 없으면 UPDATE/DELETE가 RLS·필터를 통과 못 한다.
- 쓰기: `S` 변경 지점에서 해당 테이블 upsert. 성공 응답 후 UI 반영(도와주세요는 반드시 응답 후).
- 오프라인: 쓰기 실패는 토스트. 도와주세요는 실패 화면. 큐잉은 1차 범위 밖.

## 5. 보안·운영
- 키: anon 키만 클라이언트. service_role·VAPID 개인키는 Edge Function 환경변수.
- 계정: 팀 공용(GitHub 비공개, Vercel, Supabase 개발용·파일럿용 서울).
- 모니터링: notification_log 결과, Supabase 로그. 파일럿 중 **매일 1회** 확인(sos no_response·푸시 실패).
- 주 간병인 복구(재연결 2-8 전): 폰이 바뀌거나 "처음부터 다시 시작"을 눌렀으면 팀이 새 익명 uid를 받아 `update members set user_id = '<new uid>' where room_id = '<room>' and role = 'primary'`로 붙인다. 2-8 이후는 앱의 6자리 재연결.
- Supabase 무료 플랜 일시정지 대비: 파일럿 전 Pro 검토, 발표 전날 접속.
