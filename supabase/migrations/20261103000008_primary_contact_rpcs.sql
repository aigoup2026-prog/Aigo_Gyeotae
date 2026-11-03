-- 곁에 1차 — 주 간병인이 가족 연락처를 관리하는 함수 3개 (사용자 승인 2026-11-03)
-- 배경: members 는 "본인 행만 update" 정책이라 주 간병인이 가족 전화번호·'먼저 전화'·번호만 있는 가족을 못 고쳤다.
-- 정책을 넓히는 대신 security definer 함수로 열어, 고칠 수 있는 칸을 phone·sos_first·app_less 추가로만 제한한다.
-- 이름·역할·동의 시각·user_id 는 여전히 못 바꾼다.

-- 내가 주 간병인인 가족방 (없으면 null)
create or replace function my_primary_room() returns uuid
language sql security definer stable set search_path = public as $$
  select room_id from members where user_id = auth.uid() and role = 'primary' limit 1
$$;
revoke all on function my_primary_room() from public;
grant execute on function my_primary_room() to authenticated;

-- 가족 전화번호 고치기 (같은 방, 주 간병인만, 본인 행 제외)
create or replace function set_member_phone(p_member uuid, p_phone text) returns void
language plpgsql security definer set search_path = public as $$
declare v_room uuid := my_primary_room();
begin
  if v_room is null then raise exception '주 간병인만 할 수 있어요'; end if;
  update members set phone = nullif(trim(p_phone), '')
   where id = p_member and room_id = v_room and role <> 'primary';
  if not found then raise exception '이 가족방의 구성원이 아니에요'; end if;
end $$;
revoke all on function set_member_phone(uuid, text) from public;
grant execute on function set_member_phone(uuid, text) to authenticated;

-- '도와주세요' 때 먼저 전화할 가족 정하기 (한 명만 true)
create or replace function set_sos_first(p_member uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_room uuid := my_primary_room();
begin
  if v_room is null then raise exception '주 간병인만 할 수 있어요'; end if;
  if not exists (select 1 from members where id = p_member and room_id = v_room and role <> 'primary') then
    raise exception '이 가족방의 구성원이 아니에요';
  end if;
  update members set sos_first = (id = p_member) where room_id = v_room and role <> 'primary';
end $$;
revoke all on function set_sos_first(uuid) from public;
grant execute on function set_sos_first(uuid) to authenticated;

-- 앱 없는 가족(번호만) 추가. user_id 없음 → 초대 코드 없이도 전화 순서에 들어간다. 돌려주는 값: member id
create or replace function add_app_less_member(p_name text, p_rel text, p_phone text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_room uuid := my_primary_room(); v_id uuid;
begin
  if v_room is null then raise exception '주 간병인만 할 수 있어요'; end if;
  if trim(coalesce(p_name, '')) = '' then raise exception '이름이 필요해요'; end if;
  insert into members(room_id, user_id, name, rel, phone, role, app_less)
  values (v_room, null, trim(p_name), nullif(trim(p_rel), ''), nullif(trim(p_phone), ''), 'family', true)
  returning id into v_id;
  return v_id;
end $$;
revoke all on function add_app_less_member(text, text, text) from public;
grant execute on function add_app_less_member(text, text, text) to authenticated;
