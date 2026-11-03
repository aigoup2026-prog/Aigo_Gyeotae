-- 곁에 1차 — 테이블 권한 + 가족방 자가 입장 차단
-- 배경: 0001을 Supabase 대시보드가 아닌 직접 접속으로 적용해서, 평소 자동으로 붙는
--       anon/authenticated/service_role 권한이 public 테이블에 없었다 ("permission denied for table ...").
--       RLS는 권한이 있는 뒤에 행 단위로 거른다. 둘 다 있어야 한다.

grant usage on schema public to anon, authenticated, service_role;
grant all on all tables    in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant all on all functions in schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;

-- 코드 테이블 3개는 서버만: anon/authenticated 권한 회수 (RLS 정책 없음 + 권한 없음, 이중 차단)
revoke all on invites, relink_codes, care_card_links from anon, authenticated;
-- notification_log도 서버만 쓴다. 읽기는 구성원 정책으로 허용되므로 insert/update/delete만 회수
revoke insert, update, delete on notification_log from anon, authenticated;

-- 자가 입장 차단: members 자기 행 insert는 "내가 만든 가족방"에만.
-- (초대로 들어오는 가족·도우미는 invite-accept가 service_role로 넣는다)
create or replace function i_created_room(p_room uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from rooms where id = p_room and created_by = auth.uid())
$$;
revoke all on function i_created_room(uuid) from public;
grant execute on function i_created_room(uuid) to authenticated, anon;

drop policy members_insert_self on members;
create policy members_insert_self on members for insert to authenticated
  with check (user_id = auth.uid() and role = 'primary' and i_created_room(room_id));
