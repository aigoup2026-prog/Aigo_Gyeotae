-- 0032 재연결 숫자를 주 간병인 말고 다른 구성원 자리로도 (2026-11-17 사용자 "추천대로 진행")
-- relink_codes.member_id: 어느 자리로 잇는지. 비어 있으면 지금처럼 그 방 주 간병인 자리.
-- 이 칸이 채워진 숫자는 운영자 페이지(ops_relink_issue)에서만 만들어요. 확인은 그대로 relink Edge Function.
alter table relink_codes add column if not exists member_id uuid references members(id) on delete cascade;

-- 옛 1개 인자 함수는 지우고, 대상 구성원을 받는 함수로 (비우면 주 간병인)
drop function if exists ops_relink_issue(uuid);
create or replace function ops_relink_issue(p_room uuid, p_member uuid default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_code text; v_exp timestamptz := now() + interval '10 minutes'; i int; t members%rowtype; v_label text;
begin
  if not is_ops() then raise exception 'not_ops' using errcode = '42501'; end if;
  if p_member is null then
    select * into t from members where room_id = p_room and role = 'primary';
    if t.id is null then raise exception '이 가족방에 주 간병인이 없어요'; end if;
  else
    select * into t from members where id = p_member and room_id = p_room;
    if t.id is null then raise exception '이 가족방의 구성원이 아니에요'; end if;
    if coalesce(t.app_less, false) then raise exception '앱을 쓰지 않는 구성원이에요'; end if;
    if t.expires_at is not null and t.expires_at < now() then raise exception '기간이 끝난 구성원이에요'; end if;
  end if;
  select label into v_label from ops_member_labels(p_room) where member_id = t.id;
  for i in 1..8 loop
    v_code := (100000 + floor(random() * 900000))::int::text;
    continue when v_code = '999999';
    begin
      insert into relink_codes(room_id, code, expires_at, created_by, member_id)
        values (p_room, v_code, v_exp, auth.uid(), case when t.role = 'primary' then null else t.id end);
      insert into ops_access_log(ops_user, action, room_id, detail)
        values (auth.uid(), 'relink_issue', p_room, jsonb_build_object('code', left(v_code, 2) || '•••' || right(v_code, 1), 'member', t.id, 'label', v_label));
      return jsonb_build_object('code', v_code, 'expires_at', v_exp, 'member', t.id, 'label', v_label, 'role', t.role);
    exception when unique_violation then null;
    end;
  end loop;
  raise exception '숫자를 만들지 못했어요. 다시 눌러 주세요';
end $$;
revoke all on function ops_relink_issue(uuid, uuid) from public, anon;
grant execute on function ops_relink_issue(uuid, uuid) to authenticated;

-- 목록에 '누구 자리' 표시 (ops_codes 다시 정의: for 칸만 추가)
create or replace function ops_codes(p_days int default 7) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare out jsonb;
begin
  if not is_ops() then raise exception 'not_ops' using errcode = '42501'; end if;
  with rn as (select * from ops_room_no()),
  cx as (select (detail->>'id')::uuid as id from ops_access_log where action = 'cancel_code')
  select jsonb_build_object(
    'relink', coalesce((select jsonb_agg(jsonb_build_object(
        'id', c.id, 'room_id', c.room_id, 'room_no', rn.no, 'by', ops_who(c.room_id, c.created_by), 'created_at', c.created_at,
        'for', coalesce((select l.label from ops_member_labels(c.room_id) l where l.member_id = c.member_id), '주 간병인'),
        'code', left(c.code, 2) || '•••' || right(c.code, 1), 'expires_at', c.expires_at, 'used_at', c.used_at,
        'status', case when c.used_at is not null then 'used' when c.id in (select id from cx) then 'cancelled' when c.expires_at <= now() then 'expired' else 'live' end)
        order by c.created_at desc)
      from relink_codes c join rn on rn.room_id = c.room_id where c.created_at > now() - make_interval(days => p_days)), '[]'::jsonb),
    'invites', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'room_id', i.room_id, 'room_no', rn.no, 'role', i.role, 'by', ops_who(i.room_id, i.created_by), 'expires_at', i.expires_at) order by i.expires_at)
      from invites i join rn on rn.room_id = i.room_id where i.used_at is null and i.expires_at > now()), '[]'::jsonb))
  into out;
  insert into ops_access_log(ops_user, action) values (auth.uid(), 'view_codes');
  return out;
end $$;
