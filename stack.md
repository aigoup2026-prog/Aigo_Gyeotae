# stack.md — Tech Stack Reference (고정)

> 1차 동안 바꾸지 않는다. 바꾸려면 adr.md에 결정을 남기고 CLAUDE.md를 갱신한다.

## 프론트
| 항목 | 값 | 메모 |
|---|---|---|
| 언어 | HTML + CSS + 바닐라 JS (ES2020) | 프로토타입 `index.html` 그대로 |
| 상태 | 전역 객체 `S` + 렌더 함수 | 프레임워크 없음 |
| 글꼴 | Noto Sans KR (파일 동봉) | 오프라인에서도 깨지지 않게 |
| supabase-js | 2.49.1, `js/vendor/`에 같은 파일 동봉 (2026-11-10, CDN 대신) | CDN이 막힌 폰에서 앱이 조용히 멈추던 문제. 올릴 때 파일·sw.js 셸 목록·캐시 이름을 같이 바꾼다 |
| PWA | `manifest.webmanifest`, `sw.js` | 셸 캐시 + 푸시 수신 |
| 아이콘 | 192, 512, 마스커블 512, iOS 180 | `/icons/` |
| 브라우저 API | SpeechRecognition, Web Share, Notification/Push, `tel:` | 키 불필요 |
| 지원 범위 | 안드로이드 크롬·삼성 인터넷 (기준), iOS 사파리 16.4+ (홈 화면 설치 후) | |

## 백엔드 (Supabase, 서울)
| 항목 | 쓰는 곳 | 설정 위치 |
|---|---|---|
| Auth 익명 로그인 | 회원가입 없는 입장 | Authentication → Providers → Anonymous |
| Postgres + RLS | 모든 기록 | Database, `supabase/migrations/` |
| Realtime | tasks·slots·sos·moods·cheers·rest_requests 즉시 반영 | Database → Replication |
| Edge Functions (Deno) | `send-push`, `invite-accept`, `relink`, `card-share` | `supabase/functions/` |
| pg_cron + pg_net | 예약 작업, DB→함수 호출 | Database → Extensions |
| 플랜 | Free → 파일럿 전 Pro(월 $25) 검토 | 일시정지·백업 |

## 호스팅·배포
| 항목 | 값 |
|---|---|
| 호스팅 | Vercel (정적), GitHub 연동 자동 배포 |
| 레포 | github.com/aigoup2026-prog/Aigo_Gyeotae (비공개) |
| 브랜치 | `main` = 파일럿 배포. 기능은 브랜치 → PR → main |
| 커밋 작성자 | Vercel은 커밋 작성자가 연결된 GitHub 계정이 아니면 배포를 BLOCKED 처리. 이 PC는 `342397979+aigoup2026-prog@users.noreply.github.com`로 설정. 팀원도 자기 GitHub 이메일로 커밋 |
| 주소 | https://gyeotae-lake.vercel.app (프로젝트 `gyeotae`) |
| 롤백 | Vercel 이전 배포 Promote |
| 도메인 | 미정 (연 1~3만 원) |

## 키·환경변수
| 키 | 어디에 | 공개 |
|---|---|---|
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | 클라이언트 `js/supabase.js` | 공개 가능 |
| `SUPABASE_SERVICE_ROLE_KEY` | Edge Function 환경변수만 | 비공개 |
| `VAPID_PUBLIC_KEY` | 클라이언트 | 공개 |
| `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Edge Function 환경변수만 | 비공개 |
| `PUSH_HOOK_SECRET` | Edge Function 환경변수 + DB Vault(`push_hook_secret`) — 둘이 같아야 트리거가 send-push를 부를 수 있다 | 비공개 |
| `SUPABASE_ACCESS_TOKEN` | `.env`만. CLI 배포용(범위 지정 토큰, 60일) | 비공개 |
| 생성 | `npx web-push generate-vapid-keys` | |

보관: 팀 비밀번호 관리 앱. 단톡방·노션·GitHub 금지.

## 쓰지 않는 것 (1차)
솔라피 SMS · 카카오 REST/JS 키 · Supabase Storage(예외: 목소리 녹음 비공개 버킷 `voices`(2026-11-17 ADR-020)·마음 날씨 사진 `photos`(2026-11-25 ADR-022) 만) · Next.js/React · 외부 분석 도구

## 비용
전부 무료 범위. 예외: Supabase Pro(선택, 월 $25), 도메인(연 1~3만 원).
