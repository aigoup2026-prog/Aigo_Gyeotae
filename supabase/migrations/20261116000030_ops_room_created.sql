-- 0030 운영자 점검판에 가족방 만든 시각 (2026-11-16 사용자 요청). ops_dashboard 의 rooms 에 created_at 만 더해요 — 나머지는 0028 과 같아요.
create or replace function ops_dashboard() returns jsonb
language plpgsql volatile security definer set search_path = public, cron as $$   -- 기록(insert)을 하니 volatile
declare
  today date := (now() at time zone 'Asia/Seoul')::date;
  out jsonb;
begin
  if not is_ops() then raise exception 'not_ops' using errcode = '42501'; end if;

  with rn as (select * from ops_room_no()),
  mem as (
    select m.*, rn.no as room_no,
           row_number() over (partition by m.room_id, (m.role = 'primary') order by m.created_at) as k
      from members m join rn on rn.room_id = m.room_id
  ),
  subs as (select member_id, count(*) filter (where dead_at is null) as live from push_subscriptions group by member_id),
  r as (
    select rn.no, rooms.id, rooms.created_at,
      (select count(*) from members x where x.room_id = rooms.id and x.role = 'primary') as n_primary,
      (select count(*) from members x where x.room_id = rooms.id and x.role <> 'primary') as n_family,
      (select jsonb_build_object('v', mi.v, 'share', mi.share, 'at', mi.created_at) from minds mi where mi.room_id = rooms.id and mi.day = today limit 1) as mind,
      (select count(*) from tasks t where t.room_id = rooms.id and not t.ended and (t.date is null or t.date = today)) as tasks_total,
      (select count(distinct d.task_id) from task_done d where d.room_id = rooms.id and d.done_date = today) as tasks_done,
      (select count(*) from care_notes c where c.room_id = rooms.id and c.day = today) as diary,
      (select count(*) from notification_log nl where nl.room_id = rooms.id and nl.sent_at > now() - interval '24 hours' and (nl.result like 'failed%' or nl.result = 'no_subscription')) as push_fail,
      (select string_agg(nl.kind, ',' order by nl.kind) from (select distinct kind from notification_log where room_id = rooms.id and kind like 'nonews.%' and (sent_at at time zone 'Asia/Seoul')::date = today) nl) as nonews_today,
      to_char(rooms.no_news_at, 'HH24:MI') as no_news_at,
      (select max(x.last_seen_at) from members x where x.room_id = rooms.id) as last_seen,
      (select count(*) from members x left join subs s on s.member_id = x.id where x.room_id = rooms.id and x.user_id is not null and not x.app_less and coalesce(s.live, 0) = 0) as push_off
    from rooms join rn on rn.room_id = rooms.id
  )
  select jsonb_build_object(
    'today', today,
    'rooms', coalesce((select jsonb_agg(jsonb_build_object(
        'no', no, 'id', id, 'created_at', created_at, 'n_primary', n_primary, 'n_family', n_family, 'mind', mind,
        'tasks_total', tasks_total, 'tasks_done', tasks_done, 'diary', diary, 'push_fail', push_fail,
        'nonews_today', nonews_today, 'no_news_at', no_news_at, 'last_seen', last_seen, 'push_off', push_off) order by no) from r), '[]'::jsonb),
    'members_with_app', (select count(*) from members where user_id is not null and not app_less),
    'failures', coalesce((select jsonb_agg(f order by f->>'at' desc) from (
        select jsonb_build_object('at', nl.sent_at, 'room_no', mem.room_no, 'kind', nl.kind, 'result', nl.result,
                 'to', case when mem.role = 'primary' then '주 간병인 ' || chr(64 + mem.k::int) else '가족 ' || chr(96 + mem.k::int) end) as f
          from notification_log nl left join mem on mem.id = nl.to_member
         where nl.sent_at > now() - interval '24 hours' and (nl.result like 'failed%' or nl.result = 'no_subscription')
         order by nl.sent_at desc limit 30) q), '[]'::jsonb),
    'cron', coalesce((select jsonb_agg(jsonb_build_object('job', j.jobname, 'schedule', j.schedule, 'active', j.active,
        'last', (select max(d.start_time) from cron.job_run_details d where d.jobid = j.jobid),
        'status', (select d.status from cron.job_run_details d where d.jobid = j.jobid order by d.start_time desc limit 1)) order by j.jobname) from cron.job j), '[]'::jsonb)
  ) into out;

  insert into ops_access_log(ops_user, action) values (auth.uid(), 'view_dashboard');
  return out;
end $$;
