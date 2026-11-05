-- 곁에 1차 — '처음부터 다시 시작'(주 간병인)이 서버에서 실패하던 버그 수정
-- 원인: members_update_self 가 using 만 있고 with check 가 없으면 with check = using 이 되어,
--       user_id 를 null 로 비우는 update 가 "새 행이 본인 행이 아님"으로 거부된다.
drop policy members_update_self on members;
create policy members_update_self on members for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() or user_id is null);
