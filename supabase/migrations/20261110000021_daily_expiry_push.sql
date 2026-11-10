-- 일일 도우미 기간 알림 (2026-11-10 사용자 요청: "기한이 1일 남았을 때, 1시간 남았을 때 알림")
-- 기간(members.expires_at)은 언제나 KST 23:59:59 이므로
--   하루 전 = 전날 18:00 KST (자정 직전 알림은 피한다),  1시간 전 = 22:59:59 KST.
-- 5분 cron. 알림 시각부터 15분 창 안에서만 보내고, 같은 사람·단계는 send-push 의 dedupe_key(event:id:step:받는이)가 한 번만 보낸다.
-- 받는 사람: 그 일일 도우미 본인 + 주 간병인·주 관리자 (send-push 'daily.expiry')
create or replace function push_daily_expiry() returns int
language plpgsql security definer set search_path = public as $$
declare
  r record; n int := 0;
  d1 timestamptz; h1 timestamptz;
begin
  for r in
    select m.id, m.room_id, m.name, m.expires_at
      from members m
     where m.role = 'daily'
       and m.expires_at is not null
       and m.expires_at > now()
  loop
    d1 := r.expires_at - interval '1 day' - interval '5 hours 59 minutes 59 seconds';   -- 전날 18:00 KST
    h1 := r.expires_at - interval '1 hour';                                                -- 22:59:59 KST
    if now() >= d1 and now() < d1 + interval '15 minutes' then
      perform notify_push('daily.expiry', r.room_id,
        jsonb_build_object('id', r.id, 'name', r.name, 'step', 'd1',
                           'until', to_char(r.expires_at at time zone 'Asia/Seoul', 'MM/DD HH24:MI')));
      n := n + 1;
    elsif now() >= h1 and now() < h1 + interval '15 minutes' then
      perform notify_push('daily.expiry', r.room_id,
        jsonb_build_object('id', r.id, 'name', r.name, 'step', 'h1',
                           'until', to_char(r.expires_at at time zone 'Asia/Seoul', 'MM/DD HH24:MI')));
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;
revoke all on function push_daily_expiry() from public;

select cron.schedule('daily-expiry', '*/5 * * * *', $$ select push_daily_expiry() $$);   -- 5분마다 (UTC/KST 무관)
