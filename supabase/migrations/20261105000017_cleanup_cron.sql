-- 곁에 2-9 정리 cron — 매일 KST 04:00 (UTC 19:00). design.md §4 "정리 (90일 지난 로그, dead 구독, 만료 코드)"
-- 지우는 것만 적는다. 가족방(rooms)·기록(moods·sos·tasks·slots·cheers·rest_requests·care_card)은 절대 지우지 않는다.
--   1) notification_log: sent_at 이 90일 지난 행
--   2) push_subscriptions: dead_at(404/410로 죽음)이 7일 지난 행 — 며칠은 원인 확인용으로 남긴다
--   3) invites · relink_codes · care_card_links: expires_at 이 하루 넘게 지난 행 (쓰였든 아니든. 코드는 1회용이라 다시 쓸 일이 없다)
-- 적용 상태: 2026-11-05
create or replace function cleanup_old() returns jsonb
language plpgsql security definer set search_path = public as $$
declare n_log int; n_sub int; n_inv int; n_rl int; n_card int;
begin
  delete from notification_log where sent_at < now() - interval '90 days';
  get diagnostics n_log = row_count;
  delete from push_subscriptions where dead_at is not null and dead_at < now() - interval '7 days';
  get diagnostics n_sub = row_count;
  delete from invites where expires_at < now() - interval '1 day';
  get diagnostics n_inv = row_count;
  delete from relink_codes where expires_at < now() - interval '1 day';
  get diagnostics n_rl = row_count;
  delete from care_card_links where expires_at < now() - interval '1 day';
  get diagnostics n_card = row_count;
  return jsonb_build_object('notification_log', n_log, 'push_subscriptions', n_sub, 'invites', n_inv, 'relink_codes', n_rl, 'care_card_links', n_card);
end $$;
revoke all on function cleanup_old() from public;

select cron.unschedule(jobid) from cron.job where jobname = 'cleanup';
select cron.schedule('cleanup', '0 19 * * *', $$ select cleanup_old() $$);   -- UTC 19:00 = KST 04:00
