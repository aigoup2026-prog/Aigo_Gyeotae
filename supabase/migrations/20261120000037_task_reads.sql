-- 2026-11-20 포스터 시안: 부탁한 일 옆에 가족 누가 읽었는지 동그라미로 보여 주기 (사용자 결정 '읽음 기록 새로 만들기')
-- permissions.md '부탁 읽음' 줄. 알림 없음, 실시간만.

create table if not exists task_reads (
  room_id    uuid not null references rooms(id) on delete cascade,
  task_id    uuid not null references tasks(id) on delete cascade,
  member_id  uuid not null references members(id) on delete cascade,  -- 읽은 가족
  read_at    timestamptz not null default now(),
  primary key (task_id, member_id)
);
create index if not exists task_reads_room on task_reads (room_id);
alter table task_reads enable row level security;
-- 보기: 같은 가족방 전원
create policy task_reads_select on task_reads for select using (room_id in (select my_room_ids()));
-- 남기기: 본인 이름으로만, 그 할 일이 같은 가족방일 때만
create policy task_reads_insert on task_reads for insert
  with check (room_id in (select my_room_ids())
    and member_id in (select id from members where user_id = auth.uid() and room_id = task_reads.room_id)
    and task_id in (select id from tasks where room_id = task_reads.room_id));
-- 고치기·지우기 정책 없음 (지우기는 아래 트리거만)

-- 다시 부탁하거나 부탁을 취소하면 그 할 일의 읽음을 비워요 (새 부탁은 '아직 안 읽었어요'부터)
create or replace function task_reads_reset() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.ask_status is distinct from old.ask_status and new.ask_status in ('asked','none') then
    delete from task_reads where task_id = new.id;
  end if;
  return new;
end $$;
drop trigger if exists task_reads_reset on tasks;
create trigger task_reads_reset after update of ask_status on tasks
  for each row execute function task_reads_reset();

alter publication supabase_realtime add table task_reads;
alter table task_reads replica identity full;
