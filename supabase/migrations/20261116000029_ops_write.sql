-- 0029 운영자 페이지 2단계: 쓰기 기능 (2026-11-16, ADR-018, admin-design.md §10)
-- 가족방 상세·구성원 내보내기·주 간병인 넘기기·재연결 숫자 발급/취소·초대 숫자 취소·가족방 영구 삭제.
-- 모두 security definer, 첫 줄 is_ops(), 실행 결과를 ops_access_log 에. 앱 테이블·정책은 바꾸지 않아요.
-- 가족방 삭제는 CLAUDE.md 의 유일한 예외: 화면 이름 입력 + 확인 2번 + 여기서 확인 문구를 다시 검사, 지우기 전 개수·이유 기록.

-- 구성원 가명: 주 간병인 A, 가족 a·b·c (방 안 들어온 순서)
create or replace function ops_member_labels(p_room uuid) returns table(member_id uuid, label text)
language sql stable security definer set search_path = public as $$
  select id, case when role = 'primary' then '주 간병인 ' || chr(64 + k::int) else '가족 ' || chr(96 + k::int) end
  from (select id, role, row_number() over (partition by (role = 'primary') order by created_at) as k from members where room_id = p_room) x
$$;
revoke all on function ops_member_labels(uuid) from public, anon, authenticated;   -- 내부용

-- 숫자를 만든 사람 표시: 운영자 이름 또는 그 방 구성원 가명
create or replace function ops_who(p_room uuid, p_uid uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select '운영자 ' || name from ops_users where user_id = p_uid),
    (select l.label from members m join ops_member_labels(p_room) l on l.member_id = m.id where m.room_id = p_room and m.user_id = p_uid limit 1),
    '예전 구성원')
$$;
revoke all on function ops_who(uuid, uuid) from public, anon, authenticated;

-- 1) 가족방 상세 (p_reveal=true 면 실명도 — 기록)
create or replace function ops_room_detail(p_room uuid, p_reveal boolean default false) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare out jsonb; v_no int;
begin
  if not is_ops() then raise exception 'not_ops' using errcode = '42501'; end if;
  select no into v_no from ops_room_no() where room_id = p_room;
  if v_no is null then raise exception '없는 가족방이에요'; end if;
  select jsonb_build_object(
    'id', r.id, 'no', v_no, 'created_at', r.created_at, 'no_news_at', to_char(r.no_news_at, 'HH24:MI'),
    'patient', case when p_reveal then r.patient_name end,
    'members', coalesce((select jsonb_agg(jsonb_build_object(
        'id', m.id, 'label', l.label, 'role', m.role,
        'name', case when p_reveal then m.name end, 'rel', case when p_reveal then m.rel end,
        'app', (m.user_id is not null and not coalesce(m.app_less, false)),
        'subs', (select count(*) from push_subscriptions s where s.member_id = m.id),
        'last_seen', m.last_seen_at, 'expires_at', m.expires_at)
        order by (m.role <> 'primary'), m.created_at)
      from members m join ops_member_labels(r.id) l on l.member_id = m.id where m.room_id = r.id), '[]'::jsonb),
    'counts', jsonb_build_object(
        'members', (select count(*) from members where room_id = r.id),
        'tasks', (select count(*) from tasks where room_id = r.id),
        'minds', (select count(*) from minds where room_id = r.id),
        'notes', (select count(*) from care_notes where room_id = r.id),
        'cheers', (select count(*) from cheers where room_id = r.id),
        'rest', (select count(*) from rest_requests where room_id = r.id),
        'card', (select count(*) from care_card where room_id = r.id),
        'logs', (select count(*) from notification_log where room_id = r.id)),
    'invites', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'role', i.role, 'by', ops_who(r.id, i.created_by), 'expires_at', i.expires_at) order by i.created_at desc)
        from invites i where i.room_id = r.id and i.used_at is null and i.expires_at > now()), '[]'::jsonb))
  into out from rooms r where r.id = p_room;
  insert into ops_access_log(ops_user, action, room_id) values (auth.uid(), case when p_reveal then 'reveal_names' else 'view_room' end, p_room);
  return out;
end $$;

-- 2) 구성원 내보내기 (앱 remove_member 와 같은 규칙 + 알림 구독 정리)
create or replace function ops_remove_member(p_member uuid, p_reason text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare t members%rowtype; v_how text;
begin
  if not is_ops() then raise exception 'not_ops' using errcode = '42501'; end if;
  if coalesce(trim(p_reason), '') = '' then raise exception '이유를 적어 주세요'; end if;
  select * into t from members where id = p_member;
  if t.id is null then raise exception '없는 구성원이에요'; end if;
  if t.role = 'primary' then raise exception '주 간병인은 내보낼 수 없어요. 먼저 다른 가족에게 넘겨 주세요'; end if;
  delete from push_subscriptions where member_id = p_member;
  begin
    delete from members where id = p_member; v_how := 'deleted';
  exception when foreign_key_violation then
    update members set user_id = null, expires_at = now() where id = p_member; v_how := 'unlinked';
  end;
  insert into ops_access_log(ops_user, action, room_id, detail)
    values (auth.uid(), 'remove_member', t.room_id, jsonb_build_object('member', p_member, 'how', v_how, 'reason', p_reason));
  return jsonb_build_object('ok', true, 'how', v_how);
end $$;

-- 3) 주 간병인 넘기기 (앱 transfer_primary 와 같은 규칙)
create or replace function ops_transfer_primary(p_member uuid, p_reason text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare t members%rowtype; v_old uuid;
begin
  if not is_ops() then raise exception 'not_ops' using errcode = '42501'; end if;
  if coalesce(trim(p_reason), '') = '' then raise exception '이유를 적어 주세요'; end if;
  select * into t from members where id = p_member;
  if t.id is null then raise exception '없는 구성원이에요'; end if;
  if t.role = 'primary' then return jsonb_build_object('ok', true, 'same', true); end if;
  if t.user_id is null or coalesce(t.app_less, false) then raise exception '앱을 쓰는 구성원에게만 넘길 수 있어요'; end if;
  if t.expires_at is not null and t.expires_at < now() then raise exception '기간이 끝난 구성원이에요'; end if;
  select id into v_old from members where room_id = t.room_id and role = 'primary';
  update members set role = 'admin' where id = v_old;   -- R2 뒤 가족 = admin
  update members set role = 'primary', expires_at = null, sos_first = false where id = p_member;
  insert into ops_access_log(ops_user, action, room_id, detail)
    values (auth.uid(), 'transfer_primary', t.room_id, jsonb_build_object('from', v_old, 'to', p_member, 'reason', p_reason));
  return jsonb_build_object('ok', true);
end $$;

-- 4) 재연결 숫자 발급 (10분·1회, 999999 제외). 확인은 지금처럼 relink Edge Function 에서만
create or replace function ops_relink_issue(p_room uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_code text; v_exp timestamptz := now() + interval '10 minutes'; i int;
begin
  if not is_ops() then raise exception 'not_ops' using errcode = '42501'; end if;
  if not exists (select 1 from members where room_id = p_room and role = 'primary') then raise exception '이 가족방에 주 간병인이 없어요'; end if;
  for i in 1..8 loop
    v_code := (100000 + floor(random() * 900000))::int::text;
    continue when v_code = '999999';
    begin
      insert into relink_codes(room_id, code, expires_at, created_by) values (p_room, v_code, v_exp, auth.uid());
      insert into ops_access_log(ops_user, action, room_id, detail)
        values (auth.uid(), 'relink_issue', p_room, jsonb_build_object('code', left(v_code, 2) || '•••' || right(v_code, 1)));
      return jsonb_build_object('code', v_code, 'expires_at', v_exp);
    exception when unique_violation then null;
    end;
  end loop;
  raise exception '숫자를 만들지 못했어요. 다시 눌러 주세요';
end $$;

-- 5) 재연결·초대 숫자 취소 (행은 지우지 않고 기한을 지금으로)
create or replace function ops_code_cancel(p_kind text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_room uuid;
begin
  if not is_ops() then raise exception 'not_ops' using errcode = '42501'; end if;
  if p_kind = 'relink' then
    update relink_codes set expires_at = now() where id = p_id and used_at is null and expires_at > now() returning room_id into v_room;
  elsif p_kind = 'invite' then
    update invites set expires_at = now() where id = p_id and used_at is null and expires_at > now() returning room_id into v_room;
  else raise exception '알 수 없는 종류예요'; end if;
  if v_room is null then raise exception '이미 쓰였거나 기한이 지난 숫자예요'; end if;
  insert into ops_access_log(ops_user, action, room_id, detail) values (auth.uid(), 'cancel_code', v_room, jsonb_build_object('kind', p_kind, 'id', p_id));
  return jsonb_build_object('ok', true);
end $$;

-- 6) 숫자 목록: 재연결(최근 N일, 숫자 가림) + 쓰지 않은 초대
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

-- 7) 가족방 영구 삭제 — CLAUDE.md 유일한 예외 (ADR-018)
--    p_confirm 은 화면에 보이는 그대로 '가족방 N 삭제'. 번호는 지금 순서로 다시 계산해 맞춰 봐요(다른 방을 잘못 지우지 않게).
create or replace function ops_room_delete(p_room uuid, p_confirm text, p_reason text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_no int; v_counts jsonb;
begin
  if not is_ops() then raise exception 'not_ops' using errcode = '42501'; end if;
  if coalesce(trim(p_reason), '') = '' then raise exception '이유를 적어 주세요'; end if;
  select no into v_no from ops_room_no() where room_id = p_room;
  if v_no is null then raise exception '없는 가족방이에요'; end if;
  if trim(coalesce(p_confirm, '')) <> '가족방 ' || v_no || ' 삭제' then
    raise exception '확인 문구가 맞지 않아요. ‘가족방 % 삭제’라고 적어 주세요', v_no;
  end if;
  select jsonb_build_object(
    'members', (select count(*) from members where room_id = p_room),
    'tasks', (select count(*) from tasks where room_id = p_room),
    'minds', (select count(*) from minds where room_id = p_room),
    'notes', (select count(*) from care_notes where room_id = p_room),
    'cheers', (select count(*) from cheers where room_id = p_room),
    'rest', (select count(*) from rest_requests where room_id = p_room),
    'logs', (select count(*) from notification_log where room_id = p_room)) into v_counts;
  -- 지우기 전에 먼저 기록 (가족방 번호·개수·이유)
  insert into ops_access_log(ops_user, action, room_id, detail)
    values (auth.uid(), 'delete_room', p_room, jsonb_build_object('no', v_no, 'counts', v_counts, 'reason', p_reason, 'created_at', (select created_at from rooms where id = p_room)));
  delete from rooms where id = p_room;   -- 자식 테이블은 on delete cascade
  return jsonb_build_object('ok', true, 'no', v_no, 'counts', v_counts);
end $$;

revoke all on function ops_room_detail(uuid, boolean) from public, anon;
revoke all on function ops_remove_member(uuid, text) from public, anon;
revoke all on function ops_transfer_primary(uuid, text) from public, anon;
revoke all on function ops_relink_issue(uuid) from public, anon;
revoke all on function ops_code_cancel(text, uuid) from public, anon;
revoke all on function ops_codes(int) from public, anon;
revoke all on function ops_room_delete(uuid, text, text) from public, anon;
grant execute on function ops_room_detail(uuid, boolean) to authenticated;
grant execute on function ops_remove_member(uuid, text) to authenticated;
grant execute on function ops_transfer_primary(uuid, text) to authenticated;
grant execute on function ops_relink_issue(uuid) to authenticated;
grant execute on function ops_code_cancel(text, uuid) to authenticated;
grant execute on function ops_codes(int) to authenticated;
grant execute on function ops_room_delete(uuid, text, text) to authenticated;
