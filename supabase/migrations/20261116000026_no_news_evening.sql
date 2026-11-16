-- 곁에 무소식 시각 변경 + 주 간병인에게도 알림 (2026-11-16, ADR-017, 사용자 요청)
-- 1단계: KST 18:00 (rooms.no_news_at 기본값·기존 방 모두). 2단계: KST 22:00 고정.
-- 받는 사람·문구는 send-push 가 정한다(주 간병인 문구 추가는 함수 쪽). 여기서는 시각만 바꾼다.
-- 적용 상태: 2026-11-16

-- 1) 1단계 시각: 기본값과 기존 가족방 모두 18:00
alter table rooms alter column no_news_at set default '18:00';
update rooms set no_news_at = '18:00' where no_news_at <> '18:00';

-- 2) 주 간병인이 시각을 바꿀 때 범위: 06:00 ~ 21:00 (2단계 22:00 보다 앞서게). 지금 화면에는 바꾸는 곳이 없어요
create or replace function set_no_news_at(p_time time) returns void
language plpgsql security definer set search_path = public as $$
declare v_room uuid := my_primary_room();
begin
  if v_room is null then raise exception '주 간병인만 할 수 있어요'; end if;
  if p_time < time '06:00' or p_time > time '21:00' then raise exception '오전 6시부터 밤 9시 사이로 골라 주세요'; end if;
  update rooms set no_news_at = p_time where id = v_room;
end $$;
revoke all on function set_no_news_at(time) from public;
grant execute on function set_no_news_at(time) to authenticated;

-- 3) 무소식 검사: 2단계 기준을 14:00 → 22:00 으로 (1단계 시각이 22:00 이후인 방은 2단계 건너뜀). 나머지는 0023 그대로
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
          or (p_stage = 2 and no_news_at < time '22:00') )
       and not exists (select 1 from minds m where m.room_id = rooms.id and m.day = today)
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

-- 4) 2단계 예약: UTC 13:00 = KST 22:00 (1단계는 */5 그대로, 방 시각에 맞춰 보냄)
select cron.unschedule(jobid) from cron.job where jobname = 'no-news-second';
select cron.schedule('no-news-second', '0 13 * * *', $$ select push_no_news(2) $$);   -- UTC 13:00 = KST 22:00
