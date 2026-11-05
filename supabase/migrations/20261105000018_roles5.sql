-- 곁에 1차 — 구성원 역할 5개 + 방 관리 (사용자 결정 2026-11-05, 파일럿 시작 전. ADR-013, permissions.md)
-- 역할: primary 주 간병인(방에 한 명) · admin 주 관리자(기본 한 명, 여러 명 가능) · family 가족 · helper 간병인 · daily 일일 도우미(기간 만료)
-- 관리자(= primary 또는 admin): 초대, 연락처, 알림 시각, 역할 변경, 주 간병인 넘기기, 구성원 내보내기
-- 편집 가능(= primary·admin·family): 할 일·당번 만들기/지우기, 돌봄 카드 고치기, 쉼 신청, 공유 링크, 재연결 코드
-- helper·daily: 보기 + 했어요/맡기/다녀왔어요/확인했어요/안부. 가족 전화번호는 주 간병인 것만 보인다(room_members()).
-- 적용 상태: 2026-11-05

-- 1) 칸·제약
do $$ declare c text; begin
  for c in select conname from pg_constraint where conrelid = 'members'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%role%' loop
    execute format('alter table members drop constraint %I', c);
  end loop;
  for c in select conname from pg_constraint where conrelid = 'invites'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%role%' loop
    execute format('alter table invites drop constraint %I', c);
  end loop;
end $$;
alter table members add constraint members_role_check check (role in ('primary','admin','family','helper','daily'));
alter table members add column if not exists expires_at timestamptz;                 -- 일일 도우미: 이 시각이 지나면 가족방에 못 들어온다
create unique index if not exists members_one_primary on members(room_id) where role = 'primary';   -- 주 간병인은 방에 한 명
alter table invites add constraint invites_role_check check (role in ('family','helper','daily'));
alter table invites add column if not exists member_until timestamptz;               -- daily 초대: 가입하면 members.expires_at 로

-- 2) 멤버십 함수: 만료된 일일 도우미는 구성원이 아니다
create or replace function my_room_ids() returns setof uuid
language sql security definer stable set search_path = public as $$
  select room_id from members where user_id = auth.uid() and (expires_at is null or expires_at > now())
$$;
create or replace function my_role(p_room uuid) returns text
language sql security definer stable set search_path = public as $$
  select role from members where user_id = auth.uid() and room_id = p_room and (expires_at is null or expires_at > now())
$$;
-- 관리자(주 간병인·주 관리자)인 가족방. 기존 함수 4개(연락처·먼저 전화·번호만 가족·무소식 시각)가 이 함수를 쓰므로 그대로 넓어진다
create or replace function my_primary_room() returns uuid
language sql security definer stable set search_path = public as $$
  select room_id from members where user_id = auth.uid() and role in ('primary','admin') and (expires_at is null or expires_at > now()) limit 1
$$;
-- 편집 가능 역할
create or replace function can_edit(p_room uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select coalesce(my_role(p_room) in ('primary','admin','family'), false)
$$;
revoke all on function can_edit(uuid) from public;
grant execute on function can_edit(uuid) to authenticated, anon;

-- 3) RLS: "구성원이면 가능"을 역할 조건으로 갈아 끼운다 (옛 정책은 반드시 지운다 — OR 로 합쳐지므로)
do $$ declare t text; begin
  foreach t in array array['tasks','care_card','rest_requests'] loop
    execute format('drop policy if exists %I_insert on %I', t, t);
    execute format('drop policy if exists %I_update on %I', t, t);
    execute format('drop policy if exists %I_delete on %I', t, t);
    execute format('create policy %I_insert on %I for insert to authenticated with check (can_edit(room_id))', t, t);
    execute format('create policy %I_update on %I for update to authenticated using (can_edit(room_id))', t, t);
    execute format('create policy %I_delete on %I for delete to authenticated using (can_edit(room_id))', t, t);
  end loop;
end $$;
-- 당번: 만들기·지우기는 편집 역할, 맡기·다녀왔어요(update)는 구성원 모두
drop policy if exists slots_insert on slots;
drop policy if exists slots_delete on slots;
create policy slots_insert on slots for insert to authenticated with check (can_edit(room_id));
create policy slots_delete on slots for delete to authenticated using (can_edit(room_id));
-- 가족방 정보·쉬는 날 수·무소식 시각: 관리자만 (쉬는 날 수는 rest_set_step 이 대신 올린다)
drop policy if exists rooms_update on rooms;
create policy rooms_update on rooms for update to authenticated using (my_role(id) in ('primary','admin'));
-- 안부 읽음 처리: 주 간병인만
drop policy if exists cheers_update on cheers;
create policy cheers_update on cheers for update to authenticated using (my_role(room_id) = 'primary');

-- 4) 쉼 단계: 편집 역할만, 확정(3단계)·되돌리기 때 쉬는 날 수를 서버가 올리고 내린다
create or replace function rest_set_step(p_id uuid, p_step int, p_member uuid, p_assignee uuid default null, p_org text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v jsonb; v_room uuid; v_before jsonb;
begin
  if p_step < 0 or p_step > 3 then raise exception 'step 0~3'; end if;
  select room_id, steps_done into v_room, v_before from rest_requests where id = p_id;
  if v_room is null or not can_edit(v_room) then raise exception '쉼 신청은 주 간병인·주 관리자·가족만 진행할 수 있어요'; end if;
  update rest_requests
     set steps_done = jsonb_set(coalesce(steps_done, '[null,null,null,null]'::jsonb), array[p_step::text], coalesce(to_jsonb(p_member), 'null'::jsonb), true),
         assignee   = coalesce(assignee, p_assignee),
         org_memo   = coalesce(p_org, org_memo)
   where id = p_id
   returning steps_done into v;
  if p_step = 3 then
    if p_member is not null and ((v_before -> 3) is null or jsonb_typeof(v_before -> 3) = 'null') then
      update rooms set rest_used = least(12, rest_used + 1) where id = v_room;
    elsif p_member is null and v_before -> 3 is not null and jsonb_typeof(v_before -> 3) <> 'null' then
      update rooms set rest_used = greatest(0, rest_used - 1) where id = v_room;
    end if;
  end if;
  return v;
end $$;

-- 5) 방 관리 함수 (관리자만)
create or replace function set_member_role(p_member uuid, p_role text, p_until timestamptz default null) returns void
language plpgsql security definer set search_path = public as $$
declare v_room uuid := my_primary_room(); t members%rowtype;
begin
  if v_room is null then raise exception '주 간병인이나 주 관리자만 할 수 있어요'; end if;
  select * into t from members where id = p_member and room_id = v_room;
  if t.id is null then raise exception '이 가족방의 구성원이 아니에요'; end if;
  if t.role = 'primary' then raise exception '주 간병인은 ‘주 간병인 넘기기’로만 바꿀 수 있어요'; end if;
  if p_role not in ('admin','family','helper','daily') then raise exception '역할은 주 관리자·가족·간병인·일일 도우미 중 하나예요'; end if;
  if t.user_id is null and p_role <> 'family' then raise exception '앱을 쓰지 않는 가족은 가족으로만 둘 수 있어요'; end if;
  if p_role = 'daily' and p_until is null then raise exception '일일 도우미는 언제까지인지 정해야 해요'; end if;
  update members
     set role = p_role,
         expires_at = case when p_role = 'daily' then p_until else null end,
         sos_first = case when p_role in ('helper','daily') then false else sos_first end
   where id = p_member;
end $$;
revoke all on function set_member_role(uuid, text, timestamptz) from public;
grant execute on function set_member_role(uuid, text, timestamptz) to authenticated;

-- 주 간병인 넘기기: 대상이 주 간병인이 되고, 이전 주 간병인은 가족이 된다
create or replace function transfer_primary(p_member uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_room uuid := my_primary_room(); t members%rowtype; v_old uuid;
begin
  if v_room is null then raise exception '주 간병인이나 주 관리자만 할 수 있어요'; end if;
  select * into t from members where id = p_member and room_id = v_room;
  if t.id is null then raise exception '이 가족방의 구성원이 아니에요'; end if;
  if t.role = 'primary' then return; end if;
  if t.user_id is null or t.app_less then raise exception '앱을 쓰는 구성원에게만 넘길 수 있어요'; end if;
  if t.expires_at is not null and t.expires_at < now() then raise exception '기간이 끝난 구성원이에요'; end if;
  select id into v_old from members where room_id = v_room and role = 'primary';
  update members set role = 'family' where id = v_old;
  update members set role = 'primary', expires_at = null, sos_first = false where id = p_member;
end $$;
revoke all on function transfer_primary(uuid) from public;
grant execute on function transfer_primary(uuid) to authenticated;

-- 구성원 내보내기: 주 간병인·본인은 안 됨. 기록이 참조해 못 지우면 연결만 끊고 만료 처리
create or replace function remove_member(p_member uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_room uuid := my_primary_room(); t members%rowtype;
begin
  if v_room is null then raise exception '주 간병인이나 주 관리자만 할 수 있어요'; end if;
  select * into t from members where id = p_member and room_id = v_room;
  if t.id is null then raise exception '이 가족방의 구성원이 아니에요'; end if;
  if t.role = 'primary' then raise exception '주 간병인은 내보낼 수 없어요'; end if;
  if t.user_id = auth.uid() then raise exception '나 자신은 ‘처음부터 다시 시작’으로 나가요'; end if;
  begin
    delete from members where id = p_member;
  exception when foreign_key_violation then
    update members set user_id = null, expires_at = now() where id = p_member;
  end;
end $$;
revoke all on function remove_member(uuid) from public;
grant execute on function remove_member(uuid) to authenticated;

-- 6) 구성원 목록(앱이 쓰는 조회): 간병인·일일 도우미에게는 주 간병인 번호만 보인다
create or replace function room_members()
returns table (id uuid, user_id uuid, name text, rel text, phone text, role text, app_less boolean, sos_first boolean, expires_at timestamptz, created_at timestamptz)
language sql security definer stable set search_path = public as $$
  select m.id, m.user_id, m.name, m.rel,
         case when m.role = 'primary' or my_role(m.room_id) in ('primary','admin','family') then m.phone else null end as phone,
         m.role, m.app_less, m.sos_first, m.expires_at, m.created_at
    from members m
   where m.room_id = any(select my_room_ids())
   order by m.created_at
$$;
revoke all on function room_members() from public;
grant execute on function room_members() to authenticated;
