-- 곁에 운영자 가족방 상세: '연결 끊김'과 '앱 없음'을 나눠 알려 주기 (2026-11-17, 사용자 요청)
-- 관리자 페이지가 'app'(연결된 폰이 있고 앱 없음 표시가 아님)만 보고 재연결 버튼을 숨겨, 정작 폰 연결이 끊긴 가족 자리에
-- '재연결 숫자'가 안 보였다. 'linked'(폰 연결 여부)·'app_less'(원래 앱을 안 쓰는 가족) 두 값을 더 돌려준다. 'app'은 그대로 둔다.
-- 나머지는 0029 와 같다(운영자만, 실행 기록). 적용 상태: 2026-11-17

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
        'linked', (m.user_id is not null), 'app_less', coalesce(m.app_less, false),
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

