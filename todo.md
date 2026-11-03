# todo.md — Task List & Progress

> plan.md를 작업 단위로. 끝내면 `[x]`, 날짜와 한 줄 메모. 막힌 건 `[!]`. 회고는 맨 아래.
> 시기 표시: **[P1]** 파일럿 시작 전(필수, 11/30까지) / **[P2]** 파일럿 중 / **[OPS]** 운영

## 준비 (1단계 전)
- [ ] 팀 공용 메일·계정: GitHub(비공개)·Vercel·Supabase(서울) — 개인 계정 금지
- [ ] 비밀번호 관리 앱에 키 보관 (단톡방·노션·GitHub 금지)
- [ ] 테스트 기기 확보: 안드로이드 1(크롬·삼성 인터넷·큰 글씨), 아이폰 1
- [ ] 앱 아이콘 192·512·마스커블 512·iOS 180
- [ ] 원본 프로토타입 화면 13장 캡처 보관
- [ ] 문자 발신번호 등록 신청 (2차용, 지금 넣어두기)

## Phase 1-1 기반 [P1] ~11/7
- [x] `index.html` 레포 추가 (11/3)
- [x] Vercel 연결(사용자), https://gyeotae-lake.vercel.app — 배포본에서 설치 화면·SW·manifest·Supabase 세션 확인 (11/3)
- [x] `DEFAULT_MODE='live'`, DEMO는 `?demo`만 (11/3)
- [x] manifest.webmanifest, sw.js(셸 캐시+푸시 핸들러), 아이콘 4종 (11/3)
- [ ] 글꼴 파일 동봉 (지금은 Google Fonts 링크)
- [x] 설치 안내 화면(안드로이드·삼성·아이폰, 설치 버튼) (11/3)
- [x] Supabase 프로젝트(iopooykizpovoofzejbn, 서울) 연결, `js/supabase.js` (11/3)
- [x] 익명 로그인 ON (사용자가 대시보드에서 켬, 11/3)
- [ ] test.md 0·1장 실기기 통과 — 이제 배포 주소로 안드로이드·아이폰에서 홈 화면 설치 테스트 가능

## Phase 1-2 가족방 연결 [P1] ~11/12 → M1
- [x] 마이그레이션 15개 테이블 + `my_room_ids()`·`my_role()` — 프로젝트에 적용됨 (11/3)
- [x] RLS 45개 정책 적용됨: rooms/members 자기 행 insert, 앱 테이블 구성원 select/update/delete, insert는 moods·sos 제외, moods·sos는 primary 전용 하나만, 코드 테이블 3개 정책 없음 (11/3)
- [x] pg_cron `sos-no-response` 1분 job 등록 (1-6 선반영, 11/3)
- [x] RLS 실제 동작 검증 — 익명 2명으로 허용·거부 확인. 고친 것: GRANT 누락(0003), 자가 입장 차단(0003), rooms·members SELECT에 "내 행"(0004·0005) (11/3)
- [x] 온보딩 → rooms/members insert, consent_at — 4단계(동의) 직후 `DB.ensureRoom()`, 완료 시 `DB.syncRoom()`. 브라우저로 서버 행 확인 (11/3)
- [ ] "오늘"은 KST 날짜 조회 (1-3에서 moods·tasks 읽을 때 적용)
- [ ] 동의 문구에서 문자·가족방 삭제 약속 제거
- [x] Edge `invite-issue` + `invite-accept` 배포·검증 (11/3): 발급→가입→실시간 FAM 반영, 재사용 409, 가족의 가족 초대 403(도우미는 OK), 없는 코드 404. `APP_URL` 시크릿 설정
- [x] 앱 연결: 온보딩 5단계·가족 탭 초대 → `invite-issue`(공유 문구에 코드 포함), 가족 화면 도우미 초대 → `invite-issue('helper')`, 가입 완료 → `invite-accept` → 가족 화면 + 스냅샷·구독 (11/3)
- [x] 설치 안내에 초대 코드 크게 표시, 설치 전 코드를 localStorage에 보관(안드로이드 홈 앱 자동 이어짐), 첫 화면 "초대 코드가 있어요" 입력 화면(아이폰) (11/3)
- [x] 설치 안내가 떠 있는 동안 뒤 화면 렌더 생략 (겹침 방지) (11/3)
- [x] 결정(11/3): 설치 안내의 "그냥 여기서 볼게요"는 **일단 열어 둔다**. 브라우저 탭에서도 가입 가능. 파일럿 중 설치 이탈·아이폰 로그인 풀림이 보이면 다시 검토
- [ ] 실기기: 안드로이드 자동 채움, 아이폰 코드 수동 입력 확인
- [ ] 가족 탭·온보딩 "설치하지 않아도" 문구 수정
- [ ] "처음부터 다시 시작" = 연결만 끊기 (확인 창 "기록은 남고 이 폰만 빠져요")
- [~] `db.js` 뼈대 있음(ensureRoom·syncRoom·detachThisPhone). 스냅샷 로드 + Realtime 채널은 1-3에서
- [ ] test.md 2장 통과

## Phase 1-3 기록 공유 1부 [P1] ~11/15
- [x] 오늘 기분 → moods insert, 가족 화면 "엄마 오늘 상태"에 반영 (11/3)
- [x] tasks insert/delete + task_done + ask_status. 화면은 인덱스, 서버는 uuid(task.id). 스냅샷 로드 시 배열 재구성 (11/3)
- [x] 부탁하기 ↔ 맡았어요 양방향 realtime — 테이블당 채널 1개 + replica identity full(0006) (11/3)
- [x] 자녀(family) 세션으로 가족 화면 서버 데이터 확인: 상태·할 일·엄마 부탁·맡음 (11/3)
- [x] 세션만 남은 폰(로컬 캐시 없음)은 서버 구성원 행으로 바로 입장 (liveStart) (11/3)
- [ ] 자녀의 엄마 할 일 추가·삭제 — 코드는 같은 핸들러를 쓰므로 동작하나 실기기 확인 안 됨
- [ ] test.md 3장 앞부분 실기기 통과 (브라우저 2세션으로만 확인)
- [ ] 미결: 당번 추가 `slot-save`·쉼 신청·등급 신청 돕기가 만드는 할 일/당번은 아직 로컬만 (2-1·2-6에서 서버 연결)

## Phase 1-4 도와주세요 [P1] ~11/19
- [x] 전화 버튼(가족·119) 즉시 표시 — 서버 호출 전 렌더, 보내는 중에도 `tel:` 링크 2개 확인 (11/3)
- [x] sos insert → 응답 후 "알렸어요" / 실패 화면("알림을 보내지 못했어요" + 다시 보내기 + 전화 버튼 유지) (11/3)
- [x] 가족 "확인했어요" → `acked_by IS NULL` 조건부, 엄마 화면 실시간 "지수 확인했어요". 가족 화면 UI 버튼으로도 확인 (11/3)
- [x] 가족 0명 분기: 119 전화 + 가족 초대 안내 (프로토타입 그대로, 서버 호출 없음) (11/3)
- [x] "괜찮아졌어요" → `ended_at`. "닫기"는 화면만 숨기고 SOS 유지(`sosHidden`) (11/3)
- [x] 3분 무응답: 서버 cron이 `no_response` → 실시간으로 "직접 전화" 강조(.urge). 4분 전 시작 행으로 cron 실제 동작 확인 (11/3)
- [ ] 전화 순서(sos_first)·앱 없는 가족 번호 — 프로토타입 로직 그대로, members.sos_first/app_less 를 FAM에 실어 연결 필요
- [ ] 비행기 모드 실기기 테스트 (브라우저에서는 sosStart 실패를 흉내 내 확인)

## Phase 1-5 알림 [P1] ~11/23 → M2
- [x] VAPID 키 생성 → 공개키 config.js, 개인키·PUSH_HOOK_SECRET `.env` + Edge 시크릿 4개 설정 (11/3)
- [x] "알림 받기" 화면(`vPushAsk`): 역할별 문구, 아이폰 미설치·미지원·거부 안내 분기, 나중에(세션 동안만). 가족방 입장 후 `pushAskMaybe()`, 허용 뒤에는 `Push.sync()`로 구독 유지 (11/3)
- [x] `js/push.js` + `DB.savePushSubscription` (endpoint upsert) (11/3)
- [x] Edge `send-push` 배포(verify_jwt 끔, `x-push-secret` 헤더로만 허용): 받는 사람 규칙·문구, notification_log dedupe, 404/410 → dead_at. 직접 호출로 403·dedupe·no_subscription·failed:410·dead 확인 (11/3)
- [x] 마이그레이션 0007: pg_net 트리거 sos(insert/ack)·moods·tasks(asked/taken)·members → `notify_push()`가 Vault의 `push_hook_secret`로 send-push 호출 (11/3)
- [ ] **Vault에 push_hook_secret 넣기** — 자동화가 안전장치에 막혀 사용자가 직접: SQL Editor에서 `select vault.create_secret('<.env의 PUSH_HOOK_SECRET>', 'push_hook_secret');` 또는 `node <scratchpad>/dbtool/vault.js`. 넣기 전까지 트리거는 경고만 남기고 보내지 않음
- [ ] Vault 설정 후 트리거→함수 E2E (기분 insert → notification_log 행)
- [x] sw.js 푸시 수신·클릭 라우팅 (1-1에서 선반영) (11/3)
- [ ] 앱 완전 종료 안드로이드 폰에 SOS 알림 도착 — 실기기만 가능
- [ ] 아이폰 결과 기록 → log.md
- [ ] (1-4 보완) 전화 순서·앱 없는 가족 번호 저장 — 주 간병인이 다른 구성원 행을 고치는 RLS 정책이 필요(현재 본인 행만). 사용자 확인 후 진행. 읽기(FAM.phone, S.sosFirst)는 연결됨

## Phase 1-6 3분 무응답 [P1] ~11/25
- [ ] pg_cron 1분 job, no_response 갱신
- [ ] 엄마 화면 "직접 전화" 강조

## Phase 1-7 동의·안정화 [P1] ~11/30 → M3
- [ ] `/privacy.html` + 가입 화면 링크
- [ ] 동의서 빈칸 채우기 (팀명·연락처·삭제 기한·사례·제3자 문구) — **배포 전 리마인드**
- [ ] test.md 0·1·2·3앞·4·5·6앞·8 실기기 전부 통과
- [ ] Supabase Pro 전환 결정
- [ ] 도메인 결정
- [ ] 시작 절차 리허설 (팀 폰 2대)

## M4 파일럿 시작 [OPS] 12/1
- [ ] 3가족 섭외 확정, 기기 확인
- [ ] 가족별: 동의서 서명 → 주 간병인 설치·온보딩 동행 → 가족 초대 → SOS 실전송 확인 → 팀 연락처 전달

## Phase 2 파일럿 중 추가 [P2]
- [ ] 2-1 당번 (동시 맡기 방지) 12/2
- [ ] 2-2 달력 (date·ended) 12/3
- [ ] 2-3 약 알림 cron + 날짜 바뀜 cron 12/5
- [ ] 2-4 돌봄 카드 + 공유 링크 (Edge `card-share`, 읽기 전용) 12/7
- [ ] 2-5 안부 (글 + 말로 남기기) 12/8
- [ ] 2-6 쉼 12/10
- [ ] 2-7 무소식 cron (1단계 시각 결정 후) 12/11
- [ ] 2-8 재연결 (Edge `relink`) 12/12
- [ ] 2-9 정리 cron 12/13
- 배포마다: test.md 0장 + 해당 장 + 4장 회귀 → 가족 안내 → 배포

## Phase 3 운영·발표 [OPS]
- [ ] 주 1회 가족 통화/방문 기록 (12/4, 12/11)
- [ ] 매일 notification_log 실패·sos no_response 확인
- [ ] 12/12~14 사용 기록 집계, 가족 인터뷰, 지표 정리
- [ ] 12/15 발표 자료 (시연 여부 결정)

## 미결 (결정 나면 위로 옮김)
- [ ] 지표와 목표 수치
- [ ] 무소식 1단계 시각·받는 사람
- [ ] 약 알림 "10분 뒤에 다시" 서버 처리
- [ ] 파일럿 종료 후 삭제 기한
- [ ] 발표 구성

---

## 회고

### 주간 회고 템플릿
```
### YYYY-MM-DD (주차)
- 된 것:
- 안 된 것 / 밀린 것:
- 배운 것 (문서에 반영할 것):
- 다음 주 1순위:
```

### 2026-11-03 (0주차)
- 된 것: BRD 확정(파일럿 중심, 3가족·2주·12/1 시작, 문자 제외). 문서 세트 작성.
- 안 된 것: 레포에 코드 없음(README만).
- 배운 것: 프로토타입은 DEMO 조건이 이미 잘 분리돼 있음. 바뀌는 건 DEFAULT_MODE와 데이터 출처.
- 다음 주 1순위: Phase 1-1·1-2 (M1 11/12).
