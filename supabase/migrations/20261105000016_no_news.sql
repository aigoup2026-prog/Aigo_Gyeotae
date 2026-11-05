-- 곁에 2-7 무소식 — 오늘 기분·도와주세요가 없으면 가족에게 (design.md §4 예약 작업)
-- 1단계: 가족방마다 정한 시각(rooms.no_news_at, KST, 기본 11:00) → '먼저 전화' 가족 한 명 (send-push 가 고른다)
-- 2단계: KST 14:00 고정 → 가족 모두. 1단계 시각이 14:00 이후면 2단계는 건너뛴다.
-- 시각은 주 간병인이 앱(가족 탭 연락처 관리)에서, 운영팀은 대시보드에서 rooms.no_news_at 을 바꾼다. (ADR-012)
-- 적용 상태: 2026-11-05
alter table rooms add column if not exists no_news_at time not null default '11:00';   -- KST 벽시계

-- 주 간병인이 시각 바꾸기 (06:00 ~ 13:00 만)
create or replace function set_no_news_at(p_time time) returns void
language plpgsql security definer set search_path = public as $$
declare v_room uuid := my_primary_room();
begin
  if v_room is null then raise exception '주 간병인만 할 수 있어요'; end if;
  if p_time < time '06:00' or p_time > time '13:00' then raise exception '오전 6시부터 오후 1시 사이로 골라 주세요'; end if;
  update rooms set no_news_at = p_time where id = v_room;
end $$;
revoke all on function set_no_news_at(time) from public;
grant execute on function set_no_news_at(time) to authenticated;

-- 무소식 검사. p_stage 1 = 가족방 시각(15분 창, 5분마다 돌고 하루 1회는 send-push dedupe), 2 = 14:00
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
          or (p_stage = 2 and no_news_at < time '14:00') )
       and not exists (select 1 from moods m where m.room_id = rooms.id and (m.sent_at at time zone 'Asia/Seoul')::date = today)
       and not exists (select 1 from sos s where s.room_id = rooms.id and (s.started_at at time zone 'Asia/Seoul')::date = today)
  loop
    perform notify_push(case when p_stage = 1 then 'nonews.first' else 'nonews.second' end, r.id,
      jsonb_build_object('id', r.id, 'day', today, 'at', to_char(r.no_news_at, 'HH24:MI')));
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function push_no_news(int) from public;

select cron.unschedule(jobid) from cron.job where jobname in ('no-news-first', 'no-news-second');
select cron.schedule('no-news-first',  '*/5 * * * *', $$ select push_no_news(1) $$);   -- 가족방 시각(KST)에
select cron.schedule('no-news-second', '0 5 * * *',   $$ select push_no_news(2) $$);   -- UTC 05:00 = KST 14:00
