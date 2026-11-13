-- 개편 R2 (2026-11-14 적용): 가족 = admin 값, 마음 날씨 minds, 무소식 기준 교체, realtime. permissions.md 2역할 표 기준.

-- 1) 가족 = 주 관리자 권한: 기존 family 행을 admin 으로 (RLS·함수는 그대로 — my_primary_room 이 admin 을 이미 포함)
update members set role = 'admin' where role = 'family';
-- 앞으로의 가족 초대는 invite-issue 가 role 'admin' 으로 저장한다 (코드 변경). 열려 있는 family 초대도 admin 으로.
update invites set role = 'admin' where role = 'family' and used_at is null;

-- 2) 마음 날씨 (팀원 v2_3 vMind): 주 간병인이 하루 한 번 남기는 0~1 값 + 한 마디
create table if not exists minds (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references rooms(id) on delete cascade,
  member_id   uuid not null references members(id),           -- 쓴 사람(주 간병인)
  day         date not null,                                  -- KST
  v           numeric(4,3) not null check (v >= 0 and v <= 1), -- 0 비가 와요 … 1 활짝 맑아요
  note        text,                                           -- 오늘 한 마디
  share       boolean not null default false,                 -- 한 마디를 가족도 보게 할지
  created_at  timestamptz not null default now(),
  unique (room_id, day)                                        -- 하루 하나, 다시 남기면 update
);
alter table minds enable row level security;
-- 보기: 같은 방 전원 (note 는 share=false 면 본인만 — 화면 조회는 아래 view 를 쓴다)
create policy minds_select on minds for select using (room_id in (select my_room_ids()));
-- 쓰기·고치기: 주 간병인 본인만
create policy minds_insert on minds for insert
  with check (my_role(room_id) = 'primary' and member_id in (select id from members where user_id = auth.uid() and room_id = minds.room_id));
create policy minds_update on minds for update
  using (member_id in (select id from members where user_id = auth.uid()));

-- 가족이 읽는 뷰: share=false 인 한 마디는 가린다
create or replace view minds_shared as
  select id, room_id, member_id, day, v,
         case when share or member_id in (select id from members where user_id = auth.uid()) then note else null end as note,
         share, created_at
    from minds;
grant select on minds_shared to authenticated;

-- 3) 알림: 한 마디를 가족과 나눌 때만 (share=true insert/update)
create or replace function minds_push() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.share and coalesce(new.note,'') <> '' and (tg_op = 'INSERT' or coalesce(old.note,'') <> new.note or not old.share) then
    perform notify_push('minds.insert', new.room_id,
      jsonb_build_object('id', new.id, 'member_id', new.member_id, 'day', new.day, 'v', new.v, 'note', left(new.note, 120)));
  end if;
  return new;
end $$;
drop trigger if exists minds_push on minds;
create trigger minds_push after insert or update on minds for each row execute function minds_push();

-- 4) 무소식 기준: 오늘 마음 날씨(minds)가 없으면 (기분 moods 대신). 도와주세요(sos)가 있으면 그날은 보내지 않음은 유지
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

-- 5) Realtime
alter publication supabase_realtime add table minds;
alter table minds replica identity full;

-- 6) 초대 코드의 역할 제약: 가족 초대가 admin 값으로 발급되므로 허용 목록에 admin 추가 (적용 중 발견, 2026-11-14)
alter table invites drop constraint if exists invites_role_check;
alter table invites add constraint invites_role_check check (role in ('admin', 'family', 'helper', 'daily'));

-- 7) 뷰는 호출자 권한으로(RLS 적용). 기본값(소유자 postgres 권한)이면 다른 가족방 minds 까지 읽힌다 — 적용 중 발견, 2026-11-14
alter view minds_shared set (security_invoker = true);
revoke all on minds_shared from anon;
revoke all on minds_shared from authenticated;
grant select on minds_shared to authenticated;
