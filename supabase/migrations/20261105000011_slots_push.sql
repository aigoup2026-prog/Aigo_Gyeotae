-- 곁에 2-1 이번 주 당번 — "다녀왔어요"(slots.done_day set) → 주 간병인 푸시 (design.md §4 즉시 알림 표)
-- 적용 상태: 2026-11-05
create or replace function trg_slots_push() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and old.done_day is null and new.done_day is not null then
    perform notify_push('slots.done', new.room_id, to_jsonb(new));
  end if;
  return new;
end $$;
drop trigger if exists slots_push on slots;
create trigger slots_push after update on slots for each row execute function trg_slots_push();
