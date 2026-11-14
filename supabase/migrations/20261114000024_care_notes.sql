-- 2026-11-14 적용: 돌봄 카드 '특이사항' — 가족이 같이 보는 시간순 메모. 기본은 최근 1건, '이력 보기'로 전체.
-- permissions.md 표에 줄 추가(특이사항: 보기 O/O, 쓰기 O/O, 지우기 본인 글만).

create table if not exists care_notes (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references rooms(id) on delete cascade,
  member_id   uuid not null references members(id),          -- 쓴 사람
  body        text not null check (length(body) between 1 and 500),
  created_at  timestamptz not null default now()
);
create index if not exists care_notes_room_time on care_notes (room_id, created_at desc);
alter table care_notes enable row level security;
-- 보기: 같은 가족방 전원
create policy care_notes_select on care_notes for select using (room_id in (select my_room_ids()));
-- 쓰기: 주 간병인·가족(can_edit) 본인 이름으로만
create policy care_notes_insert on care_notes for insert
  with check (can_edit(room_id) and member_id in (select id from members where user_id = auth.uid() and room_id = care_notes.room_id));
-- 지우기: 본인 글만
create policy care_notes_delete on care_notes for delete
  using (member_id in (select id from members where user_id = auth.uid()));
-- 실시간
alter publication supabase_realtime add table care_notes;
-- 알림: 없음(brd 즉시 알림 표에 없음). 넣으려면 먼저 표에 추가.
alter table care_notes replica identity full;
