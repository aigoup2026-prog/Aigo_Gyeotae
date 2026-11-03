-- 곁에 1차 — 초기 스키마 (design.md §2)
-- 규칙: 모든 앱 테이블에 room_id, 시각은 timestamptz, PK는 uuid.
--       date·alarm_at·done_date는 KST 벽시계 값. "오늘"은 (now() at time zone 'Asia/Seoul')::date 로 조회.
-- 적용: supabase db push  (또는 SQL Editor에 그대로 붙여넣기)
-- 상태: 2026-11-03 초안, 실제 프로젝트에 아직 적용 안 됨

create extension if not exists pgcrypto;

-- ───────────────────────── 가족방·구성원 ─────────────────────────
create table rooms (
  id            uuid primary key default gen_random_uuid(),
  patient_name  text not null,
  patient_rel   text,
  needs         text[] not null default '{}',
  grade         text not null default '잘 몰라요'
                check (grade in ('1~2등급','3~5등급','인지지원등급','아직 없어요','잘 몰라요')),
  rest_used     int  not null default 0,
  created_by    uuid not null references auth.users(id),
  created_at    timestamptz not null default now()
);

create table members (
  id            uuid primary key default gen_random_uuid(),
  room_id       uuid not null references rooms(id) on delete cascade,
  user_id       uuid references auth.users(id),          -- null = 연결 끊김(처음부터 다시 시작) 또는 앱 없는 가족
  name          text not null,
  rel           text,
  phone         text,
  role          text not null check (role in ('primary','family','helper')),
  app_less      boolean not null default false,          -- 번호만 등록한 가족
  sos_first     boolean not null default false,          -- 도와주세요 때 먼저 전화
  consent_at    timestamptz,
  last_seen_at  timestamptz,
  created_at    timestamptz not null default now(),
  unique (room_id, user_id)
);
create index members_user_idx on members(user_id);

-- 코드 테이블 3개: RLS만 켜고 정책 없음 → Edge Function(service_role)만 접근
create table invites (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references rooms(id) on delete cascade,
  code        char(6) not null unique,
  role        text not null check (role in ('family','helper')),
  expires_at  timestamptz not null,
  used_at     timestamptz,
  created_by  uuid not null,
  created_at  timestamptz not null default now()
);

create table relink_codes (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references rooms(id) on delete cascade,
  code        char(6) not null unique,
  expires_at  timestamptz not null,                       -- 발급 + 10분
  used_at     timestamptz,
  created_by  uuid not null,
  created_at  timestamptz not null default now()
);

create table care_card_links (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references rooms(id) on delete cascade,
  code        text not null unique,
  expires_at  timestamptz not null,
  created_by  uuid not null,
  created_at  timestamptz not null default now()
);

-- ───────────────────────── 기록 ─────────────────────────
create table moods (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references rooms(id) on delete cascade,
  member_id   uuid not null references members(id),
  kind        text not null check (kind in ('ok','hard')),
  sent_at     timestamptz not null default now()
);
create index moods_room_day_idx on moods(room_id, sent_at desc);

create table sos (
  id            uuid primary key default gen_random_uuid(),
  room_id       uuid not null references rooms(id) on delete cascade,
  started_by    uuid not null references members(id),
  started_at    timestamptz not null default now(),
  acked_by      uuid references members(id),
  acked_at      timestamptz,
  no_response   boolean not null default false,          -- 서버 cron이 3분 뒤 표시
  ended_at      timestamptz
);
create index sos_open_idx on sos(room_id) where ended_at is null;

create table tasks (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references rooms(id) on delete cascade,
  label       text not null,
  time_desc   text,
  repeat      text not null default 'none' check (repeat in ('none','daily','weekday','dow')),
  dow         int[] not null default '{}',                -- repeat='dow'일 때 0=일 … 6=토
  date        date,                                       -- 날짜 정한 할 일 (KST). null이면 '오늘만' = created_at의 KST 날짜
  alarm_at    time,                                       -- 약 알림 시각 (KST)
  self        boolean not null default false,             -- 본인 약
  ask_status  text not null default 'none' check (ask_status in ('none','asked','taken')),
  ask_by      uuid references members(id),
  ended       boolean not null default false,             -- 지난 일정 (cron이 표시)
  created_by  uuid references members(id),
  created_at  timestamptz not null default now()
);
create index tasks_room_idx on tasks(room_id, ended);

create table task_done (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references rooms(id) on delete cascade,
  task_id     uuid not null references tasks(id) on delete cascade,
  done_date   date not null,                              -- KST
  done_at     timestamptz not null default now(),
  done_by     uuid references members(id),
  unique (task_id, done_date)
);

create table slots (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references rooms(id) on delete cascade,
  dow         int  not null check (dow between 0 and 6),
  part        text not null,                              -- 'am' | 'pm' | 'eve' 등 프로토타입 t 값 그대로
  label       text not null,
  assignee    uuid references members(id),                -- null = 비어 있음. 맡기는 assignee is null 조건부 update
  done_day    date,
  task_id     uuid references tasks(id) on delete set null,
  created_at  timestamptz not null default now()
);

create table care_card (
  room_id       uuid primary key references rooms(id) on delete cascade,
  meds          jsonb not null default '[]',
  routine       text,
  when_anxious  text,
  likes         text,
  avoid         text,
  contacts      jsonb not null default '[]',
  updated_by    uuid references members(id),
  updated_at    timestamptz not null default now()
);

create table cheers (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references rooms(id) on delete cascade,
  from_member uuid not null references members(id),
  body        text not null,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);

create table rest_requests (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references rooms(id) on delete cascade,
  date        date not null,                              -- KST
  kind        text not null,
  steps_done  jsonb not null default '[null,null,null,null]',  -- 4단계: 완료한 member_id 또는 null
  org_memo    text,
  assignee    uuid references members(id),
  created_at  timestamptz not null default now()
);

create table push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references rooms(id) on delete cascade,
  member_id   uuid not null references members(id) on delete cascade,
  endpoint    text not null unique,
  p256dh      text not null,
  auth        text not null,
  user_agent  text,
  dead_at     timestamptz,
  created_at  timestamptz not null default now()
);

create table notification_log (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references rooms(id) on delete cascade,
  to_member   uuid references members(id),
  kind        text not null,
  result      text not null,                              -- 'sent' | 'failed:<status>' | 'no_subscription'
  dedupe_key  text not null unique,
  sent_at     timestamptz not null default now()
);

-- ───────────────────────── 멤버십 함수 (RLS 재귀 방지) ─────────────────────────
create or replace function my_room_ids() returns setof uuid
language sql security definer stable set search_path = public as $$
  select room_id from members where user_id = auth.uid()
$$;

create or replace function my_role(p_room uuid) returns text
language sql security definer stable set search_path = public as $$
  select role from members where user_id = auth.uid() and room_id = p_room
$$;

revoke all on function my_room_ids() from public;
revoke all on function my_role(uuid) from public;
grant execute on function my_room_ids() to authenticated, anon;
grant execute on function my_role(uuid) to authenticated, anon;

-- ───────────────────────── RLS ─────────────────────────
alter table rooms              enable row level security;
alter table members            enable row level security;
alter table invites            enable row level security;   -- 정책 없음
alter table relink_codes       enable row level security;   -- 정책 없음
alter table care_card_links    enable row level security;   -- 정책 없음
alter table moods              enable row level security;
alter table sos                enable row level security;
alter table tasks              enable row level security;
alter table task_done          enable row level security;
alter table slots              enable row level security;
alter table care_card          enable row level security;
alter table cheers             enable row level security;
alter table rest_requests      enable row level security;
alter table push_subscriptions enable row level security;
alter table notification_log   enable row level security;

-- 1) 첫 행: 아직 멤버가 아닌 익명 사용자도 자기 가족방·자기 멤버 행은 만든다
create policy rooms_insert on rooms for insert to authenticated
  with check (created_by = auth.uid());
create policy members_insert_self on members for insert to authenticated
  with check (user_id = auth.uid());

-- rooms: 구성원만 읽고 고친다 (삭제는 아무도 — 파일럿 종료 절차는 수동)
create policy rooms_select on rooms for select to authenticated
  using (id = any(select my_room_ids()));
create policy rooms_update on rooms for update to authenticated
  using (id = any(select my_room_ids()));

-- members: 같은 방 구성원은 읽고, 본인 행만 고친다
create policy members_select on members for select to authenticated
  using (room_id = any(select my_room_ids()));
create policy members_update_self on members for update to authenticated
  using (user_id = auth.uid());

-- 2) 공통: 같은 가족방 구성원만 select/update/delete
do $$
declare t text;
begin
  foreach t in array array['moods','sos','tasks','task_done','slots','care_card','cheers','rest_requests','push_subscriptions','notification_log']
  loop
    execute format('create policy %I_select on %I for select to authenticated using (room_id = any(select my_room_ids()))', t, t);
    execute format('create policy %I_update on %I for update to authenticated using (room_id = any(select my_room_ids()))', t, t);
    execute format('create policy %I_delete on %I for delete to authenticated using (room_id = any(select my_room_ids()))', t, t);
  end loop;
end $$;

-- 3) insert: moods·sos 빼고 구성원이면 가능.
--    moods·sos는 primary 전용 정책 하나만 둔다 (permissive는 OR이므로 구성원 insert 정책을 같이 두면 제한이 사라진다)
do $$
declare t text;
begin
  foreach t in array array['tasks','task_done','slots','care_card','cheers','rest_requests','push_subscriptions']
  loop
    execute format('create policy %I_insert on %I for insert to authenticated with check (room_id = any(select my_room_ids()))', t, t);
  end loop;
end $$;

create policy moods_primary_insert on moods for insert to authenticated
  with check (my_role(room_id) = 'primary');
create policy sos_primary_insert on sos for insert to authenticated
  with check (my_role(room_id) = 'primary');
-- notification_log: 서버만 쓴다 (insert 정책 없음)

-- 4) 코드 테이블 3개: 정책 없음 → anon/authenticated 접근 불가, service_role만

-- ───────────────────────── 당번 맡기 (동시 맡기 방지) ─────────────────────────
-- 클라이언트는 직접 update 대신 이 함수를 부른다. 영향 행 0 → false
create or replace function claim_slot(p_slot uuid, p_member uuid) returns boolean
language plpgsql security invoker as $$
declare n int;
begin
  update slots set assignee = p_member where id = p_slot and assignee is null;
  get diagnostics n = row_count;
  return n > 0;
end $$;

-- ───────────────────────── Realtime ─────────────────────────
alter publication supabase_realtime add table moods, sos, tasks, task_done, slots, care_card, cheers, rest_requests, members;
