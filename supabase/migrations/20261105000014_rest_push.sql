-- 곁에 2-6 쉼 — 4단계 완료·확정(rest_requests.steps_done 에 완료자가 새로 들어옴) → 주 간병인 + 가족 푸시 (design.md §4 즉시 알림 표)
-- 되돌리기(null 로 바뀜)는 알리지 않는다. 어느 단계를 누가 마쳤는지는 record 에 step·actor 로 붙여 보낸다.
-- 적용 상태: 2026-11-05
create or replace function trg_rest_push() returns trigger language plpgsql as $$
declare i int; actor text;
begin
  if tg_op = 'UPDATE' and new.steps_done is distinct from old.steps_done then
    for i in 0..3 loop
      if (old.steps_done -> i) is null or jsonb_typeof(old.steps_done -> i) = 'null' then
        if new.steps_done -> i is not null and jsonb_typeof(new.steps_done -> i) <> 'null' then
          actor := new.steps_done ->> i;
          perform notify_push('rest.step', new.room_id, to_jsonb(new) || jsonb_build_object('step', i, 'actor', actor));
        end if;
      end if;
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists rest_push on rest_requests;
create trigger rest_push after update on rest_requests for each row execute function trg_rest_push();
