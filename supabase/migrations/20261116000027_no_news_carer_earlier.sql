-- 곁에 무소식 — 주 간병인 알림을 가족보다 30분씩 먼저 (2026-11-16, ADR-017 추가, 사용자 요청)
-- 단계 1 = 가족방 시각(기본 18:00) '먼저 전화' 가족 → 'nonews.first'
-- 단계 2 = 22:00 가족 전원 → 'nonews.second'
-- 단계 3 = 가족방 시각 −30분(기본 17:30) 주 간병인 → 'nonews.me1'  (새로)
-- 단계 4 = 21:30 주 간병인 → 'nonews.me2'  (새로)
-- 누가 받는지·문구는 send-push 가 정한다. "오늘"은 KST. 그사이 마음 날씨를 남기면 뒤 단계는 안 간다.
-- 적용 상태: 2026-11-16

create or replace function push_no_news(p_stage int) returns int
language plpgsql security definer set search_path = public as $$
declare
  kst   timestamp := now() at time zone 'Asia/Seoul';
  today date := kst::date;
  nowt  time := kst::time;
  r record; n int := 0;
begin
  for r in
    select id, no_news_at from rooms
     where ( (p_stage = 1 and no_news_at <= nowt and no_news_at > nowt - interval '15 minutes')
          or (p_stage = 3 and no_news_at - interval '30 minutes' <= nowt and no_news_at - interval '30 minutes' > nowt - interval '15 minutes')
          or (p_stage in (2, 4) and no_news_at < time '22:00') )
       and not exists (select 1 from minds m where m.room_id = rooms.id and m.day = today)
       and not exists (select 1 from moods m where m.room_id = rooms.id and (m.sent_at at time zone 'Asia/Seoul')::date = today)
       and not exists (select 1 from sos s where s.room_id = rooms.id and (s.started_at at time zone 'Asia/Seoul')::date = today)
  loop
    perform notify_push((array['nonews.first', 'nonews.second', 'nonews.me1', 'nonews.me2'])[p_stage], r.id,
      jsonb_build_object('id', r.id, 'day', today, 'at', to_char(r.no_news_at, 'HH24:MI')));
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function push_no_news(int) from public;

select cron.unschedule(jobid) from cron.job where jobname in ('no-news-me1', 'no-news-me2');
select cron.schedule('no-news-me1', '*/5 * * * *', $$ select push_no_news(3) $$);    -- 가족방 시각 −30분(KST)에
select cron.schedule('no-news-me2', '30 12 * * *', $$ select push_no_news(4) $$);    -- UTC 12:30 = KST 21:30
