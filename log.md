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
- 다음: 익명 로그인 ON 확인 → RLS 거부 테스트 → 온보딩 rooms/members insert 연결(1-2 3번).

## 아이폰 확인 기록 (단계마다 추가)
| 날짜 | 항목 | 결과 | 메모 |
|---|---|---|---|
| | 홈 화면 설치 | | |
| | 홈 앱에서 가입 후 로그인 유지 | | |
| | 앱 종료 상태 푸시 수신 | | |
| | 말로 남기기(음성 인식) | | |
