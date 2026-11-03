-- 곁에 1차 — 본인 members 행은 항상 읽을 수 있다.
-- 이유: insert ... returning 의 SELECT 검사에서 my_room_ids()(STABLE)는 같은 문장에서 방금 넣은 행을 못 본다.
drop policy members_select on members;
create policy members_select on members for select to authenticated
  using (user_id = auth.uid() or room_id = any(select my_room_ids()));
