-- 곁에 2-3 — 약·할 일 알림 cron(5분) + 날짜 바뀜 cron(KST 00:00)
-- 서버는 UTC. "오늘"·"지금"은 now() at time zone 'Asia/Seoul' 로 KST 로 바꿔 비교한다 (design.md §4).
-- "10분 뒤에 다시"는 폰 안에서만 처리한다(프로토타입 그대로). 서버는 알림 시각에 한 번만 보낸다 (2026-11-05 결정).
-- 적용 상태: 2026-11-05

-- 1) 약·할 일 알림: 오늘 보이는 할 일 중 알림 시각이 지난 지 15분 안인 것 → 주 간병인 푸시
--    5분마다 돌지만 하루 한 번만 가는 건 send-push 의 dedupe(event:id:day:member) 가 막는다.
--    '오늘 보이는' 규칙은 js/db.js apply() 와 같다: 날짜 할 일은 그 날, 매일, 평일, 매주(요일), 본인 약은 늘, '오늘만'은 만든 날만.
--    tasks.dow 는 WEEK 순서 0=월 … 6=일 (클라이언트가 그렇게 저장한다).
create or replace function push_due_alarms() returns int
language plpgsql security definer set search_path = public as $$
declare
  kst   timestamp := now() at time zone 'Asia/Seoul';
  today date := kst::date;
  nowt  time := kst::time;
  wk    int  := extract(isodow from kst)::int - 1;   -- 0=월 … 6=일
  r record; n int := 0;
begin
  for r in
    select t.id, t.room_id, t.label, t.alarm_at
      from tasks t
     where t.ended = false
       and t.alarm_at is not null
       and t.alarm_at <= nowt
       and t.alarm_at > nowt - interval '15 minutes'
       and (   (t.date is not null and t.date = today)
            or (t.date is null and t.repeat = 'daily')
            or (t.date is null and t.repeat = 'weekday' and wk between 0 and 4)
            or (t.date is null and t.repeat = 'dow' and wk = any(t.dow))
            or (t.date is null and t.repeat = 'none' and (t.self or (t.created_at at time zone 'Asia/Seoul')::date = today)) )
       and not exists (select 1 from task_done d where d.task_id = t.id and d.done_date = today)
  loop
    perform notify_push('tasks.alarm', r.room_id,
      jsonb_build_object('id', r.id, 'label', r.label, 'alarm_at', to_char(r.alarm_at, 'HH24:MI'), 'day', today));
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function push_due_alarms() from public;

-- 2) 날짜 바뀜(KST 00:00): 지난 할 일 ended 표시, 1월 1일 rest_used=0.
--    지난 당번은 조회에서 이미 숨겨지고(당번 날짜 < 오늘), 기록은 지우지 않는다.
--    기분 비우기·'오늘만' 할 일 숨김은 조회 규칙이라 여기서 할 일이 없다.
create or replace function roll_day() returns void
language plpgsql security definer set search_path = public as $$
declare today date := (now() at time zone 'Asia/Seoul')::date;
begin
  update tasks set ended = true
   where ended = false
     and ( (date is not null and date < today)
        or (date is null and repeat = 'none' and self = false and (created_at at time zone 'Asia/Seoul')::date < today) );
  if extract(month from today) = 1 and extract(day from today) = 1 then
    update rooms set rest_used = 0;
  end if;
end $$;
revoke all on function roll_day() from public;

-- cron 등록 (다시 적용해도 중복되지 않게 먼저 지운다)
select cron.unschedule(jobid) from cron.job where jobname in ('task-alarm', 'day-roll');
select cron.schedule('task-alarm', '*/5 * * * *', $$ select push_due_alarms() $$);   -- 5분마다
select cron.schedule('day-roll',   '0 15 * * *',  $$ select roll_day() $$);          -- UTC 15:00 = KST 00:00
