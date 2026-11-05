-- 곁에 2-6 쉼 — 단계 완료·되돌리기를 칸 하나만 원자적으로 바꾼다 (steps_done 배열 전체를 덮어쓰면 요청이 겹칠 때 뒤늦게 온 옛 배열이 이긴다. 2026-11-05 브라우저 테스트에서 확인)
-- security invoker: RLS(같은 가족방 구성원)가 그대로 적용된다. 맡은 사람·기관 메모는 함께 줄 수 있다.
-- 적용 상태: 2026-11-05
create or replace function rest_set_step(p_id uuid, p_step int, p_member uuid, p_assignee uuid default null, p_org text default null)
returns jsonb language plpgsql security invoker as $$
declare v jsonb;
begin
  if p_step < 0 or p_step > 3 then raise exception 'step 0~3'; end if;
  update rest_requests
     set steps_done = jsonb_set(coalesce(steps_done, '[null,null,null,null]'::jsonb), array[p_step::text], coalesce(to_jsonb(p_member), 'null'::jsonb), true),
         assignee   = coalesce(assignee, p_assignee),
         org_memo   = coalesce(p_org, org_memo)
   where id = p_id
   returning steps_done into v;
  return v;
end $$;
