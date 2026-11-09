-- 곁에 — 같은 가족방 안에서 구성원 이름 중복 금지 (사용자 결정 2026-11-09, 방법 A)
-- 배경: 화면이 사람을 이름으로 찾는다(FAM[name], memberIdByName). 같은 방에 같은 이름이 둘이면 번호 수정·담당 표시가 섞인다.
--       서버는 uuid로 구분하므로 "방 안에서 이름 유일"만 보장하면 지금 화면 구조가 안전하다. 다른 방과는 상관없다.
-- 규칙: 앞뒤 공백을 다듬고 대소문자 구분 없이 비교. 초대 가입(Edge invite-accept)과 번호만 가족 추가(add_app_less_member)가 먼저 검사해 안내 문구를 돌려준다.
-- 함께: 정리 cron에 7일 지난 cron 실행 기록 삭제 추가 (1분 작업이 하루 1,440줄을 남긴다)
-- 적용 상태: 2026-11-09
create unique index if not exists members_unique_name_per_room on members (room_id, lower(trim(name)));

-- 번호만 가족 추가: 같은 이름이 있으면 안내
create or replace function add_app_less_member(p_name text, p_rel text, p_phone text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_room uuid := my_primary_room(); v_id uuid;
begin
  if v_room is null then raise exception '주 간병인이나 주 관리자만 할 수 있어요'; end if;
  if trim(coalesce(p_name, '')) = '' then raise exception '이름이 필요해요'; end if;
  if exists (select 1 from members where room_id = v_room and lower(trim(name)) = lower(trim(p_name))) then
    raise exception '같은 이름의 가족이 이미 있어요. ‘%(아들)’처럼 구분을 붙여 주세요', trim(p_name);
  end if;
  insert into members(room_id, user_id, name, rel, phone, role, app_less)
  values (v_room, null, trim(p_name), nullif(trim(p_rel), ''), nullif(trim(p_phone), ''), 'family', true)
  returning id into v_id;
  return v_id;
end $$;
revoke all on function add_app_less_member(text, text, text) from public;
grant execute on function add_app_less_member(text, text, text) to authenticated;

-- 정리 cron: cron 실행 기록 7일 보관
create or replace function cleanup_old() returns jsonb
language plpgsql security definer set search_path = public, cron as $$
declare n_log int; n_sub int; n_inv int; n_rl int; n_card int; n_feed int; n_cron int;
begin
  delete from notification_log where sent_at < now() - interval '90 days';
  get diagnostics n_log = row_count;
  delete from push_subscriptions where dead_at is not null and dead_at < now() - interval '7 days';
  get diagnostics n_sub = row_count;
  delete from invites where expires_at < now() - interval '1 day';
  get diagnostics n_inv = row_count;
  delete from relink_codes where expires_at < now() - interval '1 day';
  get diagnostics n_rl = row_count;
  delete from care_card_links where expires_at < now() - interval '1 day';
  get diagnostics n_card = row_count;
  delete from calendar_feeds where revoked_at is not null and revoked_at < now() - interval '30 days';
  get diagnostics n_feed = row_count;
  delete from cron.job_run_details where end_time < now() - interval '7 days';
  get diagnostics n_cron = row_count;
  return jsonb_build_object('notification_log', n_log, 'push_subscriptions', n_sub, 'invites', n_inv, 'relink_codes', n_rl, 'care_card_links', n_card, 'calendar_feeds', n_feed, 'cron_runs', n_cron);
end $$;
revoke all on function cleanup_old() from public;
