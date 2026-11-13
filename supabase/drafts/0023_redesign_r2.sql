-- ┌───────────────────────────────────────────────────────────────────────┐
-- │ 초안 · 아직 적용하지 않음 (2026-11-13). 개편 R2(redesign-r2.md §3).            │
-- │ 적용할 때 permissions.md 2역할 표를 먼저 고치고 migrations/20261113000023_… 로 옮긴다. │
-- └───────────────────────────────────────────────────────────────────────┘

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
  with check (my_role() = 'primary' and member_id in (select id from members where user_id = auth.uid() and room_id = minds.room_id));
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

-- 4) 무소식 기준: 0016 push_no_news 의 moods 조건을 minds 로 교체 (적용 시 함수 본문 수정)
--    and not exists (select 1 from minds m where m.room_id = rooms.id and m.day = today)

-- 5) Realtime
-- alter publication supabase_realtime add table minds;
