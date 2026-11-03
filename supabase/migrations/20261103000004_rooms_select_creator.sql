-- 곁에 1차 — 가족방을 만든 사람은 members 행이 생기기 전에도 자기 가족방을 읽을 수 있어야 한다.
-- 이유: insert ... returning 은 SELECT 정책도 통과해야 하고, 온보딩은 rooms → members 순서로 만든다.
drop policy rooms_select on rooms;
create policy rooms_select on rooms for select to authenticated
  using (created_by = auth.uid() or id = any(select my_room_ids()));
