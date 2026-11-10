# redesign.md — 메인·쉼 개편 (2026-11-10~11 결정, 구현 전)

> 사용자가 시안을 고르는 방식으로 정한 개편 내용. 구현은 이 문서를 기준으로 하고, 바뀌면 여기 → design.md → test.md 순으로 맞춘다.
> 시안 원본(Claude 아티팩트): 메인 확정안 https://claude.ai/artifact/Q1UaAMy4ERvbWnoNK7ds3r · 상세 화면 https://claude.ai/artifact/PFLXJnGcRkftgWGXzTKSxK · 척도 https://claude.ai/artifact/5iwQHcJ1QwUtpwSNKWA5uA · 평면 스타일 https://claude.ai/artifact/5FXuRtdcjPH3bzRYsYYsqJ

## 1. 결정 요약
| 항목 | 결정 |
|---|---|
| 메인(오늘) 구조 | **큰 글씨형**: 위 "지금 할 일" 카드(청록 채움, 제목 크게, 했어요/10분 뒤에) → 오늘 항목 목록(시간순, 끝난 건 옅게) → 아래 **이번 주 한 줄 달력**(당기면 한 달) |
| 기분 3버튼·도와주세요 | **메인에서 제거**, 쉼으로도 옮기지 않고 **화면에서 뺀다**(테이블·함수는 보존, 알림만 멈춤) |
| 루틴 | **아침·점심·저녁** 시간대 묶음. 루틴 설정 화면에서 항목 넣기·끄기, 항목 추가 시트(이름·종류·시간대·시각·반복·알림) |
| 할 일 종류 | 6종 **약 · 식사 · 운동·산책 · 병원·방문 · 잠·휴식 · 그 밖의 일**. 종류마다 색과 아이콘 고정 |
| 아이콘 | **기본형 이모지(💊 🍚 🚶 🏥 🌙 📌)를 Noto Emoji 단색 평면 글꼴로**, 흰 바탕 + 종류 색 2px 테두리 동그라미(1안). 글꼴은 필요한 글자만 추려 동봉 |
| 스타일 | **평면**: 그림자·그라데이션·입체 없음. 색은 청록(강조) + 종류 색 6 |
| 달력 | 메인 아래 이번 주 한 줄, 날짜 아래 종류 색 점. 아래로 당기면 한 달(범례·다가오는 일), "이번 주만 보기"로 접음 |
| 쉼 | **하루 돌봄일기**: 맨 위 어르신 상태 5점 **구간 채움형 막대**(칸 5개, 왼쪽 매우 안 좋음 → 오른쪽 매우 좋음, 칸마다 글자) → 돌봄 기록 글(말로 남기기 포함) → 가족에게 보내기 → 지난 일기(읽음 표시) → 쉬는 날 신청 |
| 가족 홈 | 맨 위 **오늘 일기 카드**(점수·글자·글·읽음·안부 남기기) → 오늘 할 일 진행(병원 "내가 할게요", 당번 "바꾸기") → 쉬는 날 진행 |
| 알림 | **돌봄일기 → 가족·돌봄 도우미 전원**(제목 "엄마 오늘 상태 · 좋음", 본문 글 앞부분). 무소식 기준은 "오늘 일기 없음"으로. 도와주세요 알림 멈춤 |
| 간병인 본인 상태 (11/11 추가) | 일기 "가족에게 보내기"를 누르면 **화면 가운데 카드**: 질문 + 보조 문장 + 가로 선택 2개(🙂/🙁) + "이대로 보내기"(고르기 전 회색). 고르면 안내 한 줄. 값은 일기 행의 `carer_mood`(good/bad/null). 가족 화면 일기 카드 아래 한 줄, 힘든 날만 색 + "안부 전화 한 통 어때요?", 알림 본문 끝에 한 마디. 시안 https://claude.ai/artifact/9NKr9VNvvSDjYr6qK45jEd. **문구 확정(11/11)**: 질문 "본인의 상태는 어떤가요?", 보조 "일기와 함께 가족에게 전해져요.", 선택 "좋아요 / 안 좋아요". 고른 뒤 안내: 좋아요 → "다행이에요. 오늘도 수고하셨어요." / 안 좋아요 → "힘든 날이군요. 가족에게 함께 전할게요. 쉬는 날 신청도 도와드릴 수 있어요." 가족 화면: "○○ 님은 오늘 좋아요" / "○○ 님은 오늘 안 좋아요 · 안부 전화 한 통 어때요?". 건너뛰기 줄("이번엔 말하지 않을래요")은 작게 둔다(빼려면 말해 주세요) |
| ?demo | **미결** — live만 바꾸고 demo는 프로토타입 그대로(권장) / 같이 바꿈 |

## 2. 종류·색·아이콘 (고정값)
| kind | 이름 | 색 | 이모지(Noto Emoji) |
|---|---|---|---|
| med | 약 | #D9705F | 💊 |
| meal | 식사 | #6FA86E | 🍚 |
| walk | 운동·산책 | #3F9DB3 | 🚶 |
| hosp | 병원·방문 | #C95F93 | 🏥 |
| sleep | 잠·휴식 | #6B66A6 | 🌙 |
| etc | 그 밖의 일 | #A8935C | 📌 |
시간대 slot: morning(아침) · noon(점심) · evening(저녁). 시각(alarm_at)이 있으면 05–10시 아침, 11–15시 점심, 16시 이후 저녁으로 기본 배정하고 사용자가 바꿀 수 있다.

## 3. 데이터 변경 (마이그레이션 0022, 확인 후)
- `tasks` 칸 추가: `kind text not null default 'etc' check (kind in ('med','meal','walk','hosp','sleep','etc'))`, `slot text check (slot in ('morning','noon','evening'))`, `paused boolean not null default false`(루틴 끄기).
  - 기존 행: 약 알림이 있던 것(`alarm_at is not null and self`)은 kind='med', 나머지는 'etc'. slot은 alarm_at으로 위 규칙 배정, 없으면 null(시간대 없음 → 목록 맨 아래 "시간 없음").
- 새 테이블 `diaries`: `id uuid pk, room_id uuid fk, member_id uuid fk(쓴 사람), day date(KST), score int check 1..5, body text, carer_mood text check (carer_mood in ('good','bad')) null, created_at timestamptz`. `(room_id, day)`당 여러 건 가능(하루에 두 번 써도 됨). 읽음은 `diary_reads(diary_id, member_id, read_at)`.
- RLS: diaries insert는 **주 간병인·주 관리자·가족**(can_edit), select는 구성원 전원, diary_reads는 자기 행만. 표는 permissions.md에 줄 추가 후 적용.
- 알림 트리거: `diaries` insert → `notify_push('diary.insert')` → 받는 사람 = 쓴 사람 제외 전원(alive). 제목 `엄마 오늘 상태 · {글자}`, 본문 글 60자.
- 무소식 cron: `moods` 조건을 `diaries`(오늘 KST) 조건으로 교체. sos 조건은 제거.
- `moods`·`sos`·`sos_no_response` cron은 **중지**(cron.unschedule 'sos-no-response'), 테이블·함수는 남김. 도와주세요 푸시 트리거는 비활성.

## 4. 화면 변경 (index.html)
- 오늘(carer): `vHome` 전면 교체 → `vToday`: 지금 할 일 카드(현재 시각 기준 다음 미완료 항목; 없으면 "오늘 할 일을 다 했어요"), 목록, 주간 달력(`vWeekStrip`), 당기면 한 달(`vMonth`, 기존 달력 그리기 재사용).
- 쉼(carer): `vRest` 상단에 돌봄일기 블록(척도·글·보내기·지난 일기) 추가, 기존 쉬는 날 신청은 아래로.
- 가족(child): 상단에 오늘 일기 카드 추가, 기분 카드·"가족에게 전했어요" 제거.
- 루틴 설정: 새 화면 `vRoutine`(시간대별 목록·스위치·추가 시트). 진입은 오늘 화면 오른쪽 위 "루틴 설정 ›".
- 제거: 기분 3버튼, 도와주세요 버튼과 그 시트, sos 상태 띠, 기분 알림 받기 문구("오늘 기분이 앱을 닫아 두어도…")는 일기 기준 문구로.
- ?demo: 결정에 따름. live만이면 `DEMO ? 기존 vHome : vToday` 식 분기.

## 5. 글꼴
- `fonts/noto-emoji-subset.woff2`(💊🍚🚶🏥🌙📌 + 척도 얼굴 ☹🙂😀 정도) 동봉, `@font-face "Noto Emoji"`. sw.js 셸에 추가, 캐시 이름 v5.

## 6. 구현 순서 (각 단계 브라우저 확인 → 배포)
1. 0022 마이그레이션 + RLS + diary 트리거 + 무소식 교체 + sos cron 중지 (서버)
2. send-push `diary.insert` (서버)
3. 메인 오늘 화면(지금 할 일·목록·주간 달력·한 달 펼침) (화면)
4. 쉼 돌봄일기 + 가족 홈 일기 카드 (화면)
5. 루틴 설정 화면 + 추가 시트 + 종류·시간대 편집 (화면)
6. 글꼴 동봉, 제거 항목 정리, 문구, 문서(brd·design·test·permissions·adr·log)

## 7. 열어 둔 질문
- ?demo 처리(위). 
- 도와주세요를 완전히 빼면 응급 흐름(전원 알림·3분 무응답·119 안내)이 사라진다 — 사용자 확인 필요.
- 가족도 일기를 쓸 수 있게 할지(현재 안: 주 간병인·주 관리자·가족 가능, 간병인·일일 도우미는 읽기만).

## 8. permissions.md에 추가할 줄 (적용 직전에 표로 옮긴다)
| 기능 | 동작 | 주/관/가/간/일 | 지키는 곳 | 비고 |
|---|---|---|---|---|
| 하루 돌봄일기 | 보기 | O/O/O/O/O | RLS diaries_select | 지난 일기 포함 |
| 하루 돌봄일기 | 쓰기 | O/O/O/X/X | RLS diaries_insert (can_edit + 자기 member_id) | 간병인·일일 도우미는 읽기만 |
| 하루 돌봄일기 | 고치기·지우기 | 쓴 사람 본인, 당일만 | RLS + 트리거 diaries_same_day_only | |
| 일기 읽음 표시 | 쓰기 | O/O/O/O/O | RLS diary_reads_insert (자기 행) | |
| 루틴 설정(종류·시간대·끄기) | 고치기 | O/O/O/X/X | RLS tasks_update(can_edit) 그대로 | 새 칸 kind/slot/paused |

## 9. 구현 체크리스트 (구현 시작 신호 뒤 순서대로)
1. [ ] permissions.md에 §8 줄 추가 → `supabase/drafts/0022_redesign_r1.sql`을 `migrations/20261111000022_redesign_r1.sql`로 옮겨 적용(dbtool apply) → 0016 `push_no_news` 조건 교체 → `cron.unschedule('sos-no-response')` → realtime publication에 diaries 추가
2. [ ] send-push: `diary.insert` 받는 사람 = members.filter(alive && id !== record.member_id), 제목 `엄마 오늘 상태 · {SCORE_LABEL[score]}`, 본문 `{쓴이} 님의 돌봄일기 — “{body 60자}”` + carer_mood 가 있으면 ` · {쓴이} 님은 오늘 좋아요/안 좋아요`, tag `diary:{id}`. 주석의 event 목록 갱신
3. [ ] db.js: 스냅샷에 `diaries`(최근 14일)·`diary_reads`, tasks 에 kind/slot/paused 매핑(`t.kind,t.slot,t.paused`), 쓰기 `addDiary({score, body, carer_mood})`, `markDiaryRead(id)`, `setTaskKind/Slot/Paused`, 실시간 채널에 diaries 추가
4. [ ] index.html 오늘(live): `vToday` — 지금 할 일 = 오늘 항목 중 미완료·paused 아님·시각 오름차순 첫 항목(시각 없으면 slot 순), 카드 버튼 `task-done`/`alarm-later`(기존 10분 뒤 재사용). 목록 `vTodayList`, 주간 `vWeekStrip`(날짜 아래 점 = 그날 항목 kind 집합), 당기면 `vMonth`(기존 달력 그리기 재사용, 범례·다가오는 일)
5. [ ] index.html 쉼(live): 상단 `vDiaryWrite`(구간 채움형 5칸 `diary-score`, 글 `diary-body`, 말로 남기기는 기존 음성 함수 재사용, `diary-send` → `S.diaryAsk=true` 가운데 카드 → `diary-mood`(good/bad) → `diary-send-go` → addDiary → 토스트), `vDiaryList`(지난 일기, 읽음 아바타). 문구는 §1 확정 문구
6. [ ] index.html 가족(live child): 상단 `vDiaryCard`(오늘 최신 일기: 점수 글자·점수·시각·쓴이·본문·carer_mood 줄·읽음·안부 남기기 → 기존 cheers compose), 열면 `markDiaryRead`. 기분 카드·"가족에게 전했어요" 제거
7. [ ] 루틴 설정 `vRoutine` + 추가 시트 `vRoutineAdd`(이름·종류 6·시간대·시각·반복·알림) → 기존 addTask 에 kind/slot 추가. 스위치 → setTaskPaused
8. [ ] 제거(live): 기분 3버튼·sos 버튼·sos 시트·sos 상태 띠·vPushAsk 기분 문구 → 일기 문구. DEMO 는 기존 그대로(분기 유지)
9. [ ] 글꼴: Noto Emoji 서브셋(💊🍚🚶🏥🌙📌☀🌤🙂🙁) `fonts/noto-emoji-subset.woff2`, `@font-face`, sw.js 셸 + CACHE v5
10. [ ] 문서: brd 1차 변경 표, design(§데이터·§알림·§cron), test(§10 항목), permissions, adr(ADR-016 개편 R1), log. ?demo 결정 기록

## 10. test.md에 넣을 항목 초안
- [ ] 오늘: 지금 할 일이 시각 순 첫 미완료 항목이고, 했어요를 누르면 다음 항목으로 넘어간다. 모두 끝나면 "오늘 할 일을 다 했어요".
- [ ] 오늘: 끝난 항목은 옅게, 지금 항목은 청록 글자. paused 항목은 목록·알림에서 빠진다.
- [ ] 주간 달력: 날짜 아래 점이 그날 항목 종류 색과 같다. 당기면 한 달, "이번 주만 보기"로 접힌다.
- [ ] 쉼: 점수를 안 고르면 보내기가 꺼져 있다. 보내기 → 가운데 카드 → 좋아요/안 좋아요 → 이대로 보내기 → diaries 1행(score, body, carer_mood), 가족·도우미 폰에 알림(제목 "엄마 오늘 상태 · 좋음").
- [ ] 쉼: "이번엔 말하지 않을래요" → carer_mood null, 알림 본문에 상태 문장 없음.
- [ ] 가족 홈: 최신 일기가 맨 위, 열면 diary_reads 1행, 쓴 사람 폰에 읽음 아바타.
- [ ] 무소식: 오늘 일기가 있으면 1·2단계 안 감, 없으면 감(기분 테이블은 무관).
- [ ] 도와주세요: 화면에 없고, sos-no-response cron이 cron.job 에 없다.
- [ ] 루틴 설정: 항목 추가(종류·시간대·반복·알림) → 오늘 화면에 같은 아이콘·시간대로 뜬다. 스위치 끄기 → 오늘 화면에서 사라진다.
- [ ] ?demo: 프로토타입 화면 그대로(기분 버튼·도와주세요 있음).
- [ ] 아이폰·안드로이드: 이모지 6개가 Noto Emoji 평면 모양으로 동일하게 보인다.
