-- 곁에 1차 — 도와주세요 3분 무응답 cron (Phase 1-6, 시작 조건)
-- 서버는 UTC. 이 작업은 시각 비교가 상대값(3분)이라 시간대 영향 없음.
-- 상태: 2026-11-03 초안, 미적용

create extension if not exists pg_cron;

-- 3분 지났는데 아무도 확인 안 했고 아직 끝나지 않은 도와주세요 → no_response 표시
-- (Realtime으로 엄마 화면이 '직접 전화'로 바뀐다)
select cron.schedule(
  'sos-no-response',
  '* * * * *',
  $$
    update sos
       set no_response = true
     where no_response = false
       and acked_by is null
       and ended_at is null
       and started_at < now() - interval '3 minutes'
  $$
);

-- 이후 cron(2-3·2-7·2-9)은 KST 기준: (now() at time zone 'Asia/Seoul')::date / ::time 로 비교
-- 약·할 일 알림   */5 * * * *
-- 무소식 2단계    0 5 * * *    (KST 14:00)
-- 날짜 바뀜       0 15 * * *   (KST 00:00) — ended 표시, 지난 당번·쉼 정리, 1/1 rest_used=0
-- 정리            0 19 * * *   (KST 04:00)
