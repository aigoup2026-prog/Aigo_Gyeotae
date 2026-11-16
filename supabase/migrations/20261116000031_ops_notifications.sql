-- 0031 운영자 페이지: 알림 기록 (2026-11-16 사용자 요청 — 안부·마음 날씨 같은 알림 종류까지 보이게)
-- notification_log 를 종류·받는 사람(가명)·결과와 함께 돌려줘요. 알림 본문은 원래 저장하지 않아요(약 이름·진단명 없음).
-- p_room 을 주면 그 가족방만. 조회는 기록(view_notifications).
create or replace function ops_notifications(p_room uuid default null, p_hours int default 72, p_limit int default 300) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare out jsonb; v_hours int := least(greatest(coalesce(p_hours, 72), 1), 24 * 14);
begin
  if not is_ops() then raise exception 'not_ops' using errcode = '42501'; end if;
  with rn as (select * from ops_room_no()),
  mem as (select m.id, m.room_id, case when m.role = 'primary' then '주 간병인 ' || chr(64 + k::int) else '가족 ' || chr(96 + k::int) end as label
            from (select id, room_id, role, row_number() over (partition by room_id, (role = 'primary') order by created_at) as k from members) m),
  nl as (select * from notification_log where sent_at > now() - make_interval(hours => v_hours) and (p_room is null or room_id = p_room))
  select jsonb_build_object(
    'hours', v_hours,
    'summary', coalesce((select jsonb_agg(jsonb_build_object('kind', kind, 'sent', sent, 'nosub', nosub, 'failed', failed, 'dup', dup) order by sent + nosub + failed desc)
       from (select kind, count(*) filter (where result = 'sent') as sent, count(*) filter (where result = 'no_subscription') as nosub,
                    count(*) filter (where result like 'failed%') as failed, count(*) filter (where result = 'duplicate') as dup
               from nl group by kind) s), '[]'::jsonb),
    'items', coalesce((select jsonb_agg(jsonb_build_object('at', x.sent_at, 'room_id', x.room_id, 'room_no', rn.no, 'kind', x.kind,
         'to', coalesce(mem.label, case when x.to_member is null then '—' else '예전 구성원' end), 'result', x.result) order by x.sent_at desc)
       from (select * from nl order by sent_at desc limit least(greatest(coalesce(p_limit, 300), 1), 1000)) x
       left join rn on rn.room_id = x.room_id left join mem on mem.id = x.to_member), '[]'::jsonb))
  into out;
  insert into ops_access_log(ops_user, action, room_id, detail) values (auth.uid(), 'view_notifications', p_room, jsonb_build_object('hours', v_hours));
  return out;
end $$;
revoke all on function ops_notifications(uuid, int, int) from public, anon;
grant execute on function ops_notifications(uuid, int, int) to authenticated;
