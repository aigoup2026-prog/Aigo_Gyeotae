-- 곁에 2-5 안부 — cheers insert → 주 간병인 푸시 (design.md §4 즉시 알림 표)
-- 적용 상태: 2026-11-05
create or replace function trg_cheers_push() returns trigger language plpgsql as $$
begin
  perform notify_push('cheers.insert', new.room_id, to_jsonb(new));
  return new;
end $$;
drop trigger if exists cheers_push on cheers;
create trigger cheers_push after insert on cheers for each row execute function trg_cheers_push();
