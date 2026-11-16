-- 2026-11-16 적용 (사용자 허가: "그 방식으로 진행"): 운영자 페이지(admin.html, 시안 A 오늘 점검판) — 읽기 전용 1단계.
-- 원칙(admin-design.md): 앱 테이블·RLS는 그대로. 운영자는 이메일 로그인 계정 중 ops_users 에 등록된 사람만,
-- 가족방 데이터는 ops_* 함수(security definer, 첫 줄 is_ops())로만 읽고, 모든 조회를 ops_access_log 에 남긴다.
-- 표시: 가명 기본("가족방 1", "주 간병인 A", "가족 a"), 실명은 ops_room_names() 를 부를 때만(그것도 기록).

create table if not exists ops_users (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  name       text not null,
  created_at timestamptz not null default now()
);
alter table ops_users enable row level security;
drop policy if exists ops_users_self on ops_users;
create policy ops_users_self on ops_users for select using (user_id = auth.uid());   -- 등록은 대시보드(SQL)로만

create table if not exists ops_access_log (
  id       uuid primary key default gen_random_uuid(),
  ops_user uuid not null,
  action   text not null,
  room_id  uuid,
  detail   jsonb,
  at       timestamptz not null default now()
);
alter table ops_access_log enable row level security;   -- 정책 없음: 함수로만 쓰고 읽는다

create or replace function is_ops() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from ops_users where user_id = auth.uid())
$$;

-- 가족방 순번(만든 순서) — 가명 "가족방 N"
create or replace function ops_room_no() returns table(room_id uuid, no int)
language sql stable security definer set search_path = public as $$
  select id, (row_number() over (order by created_at))::int from rooms
$$;

-- 오늘 점검판: KPI · 가족방별 오늘 · 알림 실패(24시간) · 예약 작업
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
    select rn.no, rooms.id,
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
        'no', no, 'id', id, 'n_primary', n_primary, 'n_family', n_family, 'mind', mind,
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

-- 실명 보기(가족방 하나): 누르면 기록이 남는다
create or replace function ops_room_names(p_room uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare out jsonb;
begin
  if not is_ops() then raise exception 'not_ops' using errcode = '42501'; end if;
  select jsonb_build_object('patient', r.patient_name,
           'members', coalesce((select jsonb_agg(jsonb_build_object('name', m.name, 'role', m.role, 'rel', m.rel) order by (m.role <> 'primary'), m.created_at) from members m where m.room_id = r.id), '[]'::jsonb))
    into out from rooms r where r.id = p_room;
  insert into ops_access_log(ops_user, action, room_id) values (auth.uid(), 'reveal_names', p_room);
  return out;
end $$;

-- 로그인 직후 확인: 운영자인지 + 이름 (기록 남김)
create or replace function ops_whoami() returns jsonb
language plpgsql security definer set search_path = public as $$
declare n text;
begin
  select name into n from ops_users where user_id = auth.uid();
  if n is null then return jsonb_build_object('ops', false); end if;
  insert into ops_access_log(ops_user, action) values (auth.uid(), 'login');
  return jsonb_build_object('ops', true, 'name', n);
end $$;

revoke all on function is_ops() from public, anon;
revoke all on function ops_room_no() from public, anon, authenticated;   -- 내부용
revoke all on function ops_dashboard() from public, anon;
revoke all on function ops_room_names(uuid) from public, anon;
revoke all on function ops_whoami() from public, anon;
grant execute on function is_ops() to authenticated;
grant execute on function ops_dashboard() to authenticated;
grant execute on function ops_room_names(uuid) to authenticated;
grant execute on function ops_whoami() to authenticated;

-- 접근 기록 90일 보관 (KST 04:10)
select cron.unschedule('ops-log-cleanup') where exists (select 1 from cron.job where jobname = 'ops-log-cleanup');
select cron.schedule('ops-log-cleanup', '10 19 * * *', $$ delete from ops_access_log where at < now() - interval '90 days' $$);
