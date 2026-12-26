-- 0042 처방전 AI 읽기 (2026-12-27 적용, 사용자 확인. rx-ai-design.md §5)
-- 사진·읽은 글·약 이름은 어디에도 저장하지 않는다. 남기는 것은 횟수·토큰 수·동의 여부뿐.
-- cleanup_old 는 적용 직전 서버 것이 0020 과 같음을 확인하고 덮어씀.

-- 1) AI 동의 — 덧붙이기만. 마지막 줄이 지금 상태. 고치기·지우기 정책 없음
create table if not exists ai_consents (
  id         uuid primary key default gen_random_uuid(),
  room_id    uuid not null references rooms(id) on delete cascade,
  member_id  uuid not null references members(id) on delete cascade,
  version    text not null check (length(version) between 1 and 20),
  agreed     boolean not null,
  at         timestamptz not null default clock_timestamp()
);
create index if not exists ai_consents_last on ai_consents (member_id, at desc);
alter table ai_consents enable row level security;
drop policy if exists ai_consents_select on ai_consents;
create policy ai_consents_select on ai_consents for select to authenticated
  using (room_id in (select my_room_ids()));
drop policy if exists ai_consents_insert on ai_consents;
create policy ai_consents_insert on ai_consents for insert to authenticated
  with check (can_edit(room_id)
    and exists (select 1 from members m where m.id = ai_consents.member_id and m.room_id = ai_consents.room_id and m.user_id = auth.uid()));
revoke all on ai_consents from public, anon, authenticated;
grant select on ai_consents to authenticated;
grant insert (room_id, member_id, version, agreed) on ai_consents to authenticated;   -- 시각(at)은 서버가 정한다
grant select on ai_consents to service_role;

-- 2) 쓴 횟수 — 서버만 읽고 쓴다(정책 없음 = 앱에서 못 봄)
create table if not exists ai_usage (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references rooms(id) on delete cascade,
  member_id   uuid references members(id) on delete set null,
  day         date not null,                      -- 한국 날짜
  model       text not null check (length(model) <= 60),
  ok          boolean,                            -- null = 부르는 중
  in_tokens   int,
  out_tokens  int,
  ms          int,
  created_at  timestamptz not null default now()
);
create index if not exists ai_usage_day on ai_usage (day, room_id);
alter table ai_usage enable row level security;
revoke all on ai_usage from public, anon, authenticated;
grant select, insert, update on ai_usage to service_role;

-- 3) 횟수 확인 + 한 줄 잡기를 한 번에. 잠금이 있어 동시에 눌러도 제한을 넘지 못한다. 실패한 호출도 센다(비용이 나갔을 수 있음)
create or replace function ai_take(p_room uuid, p_member uuid, p_model text, p_day_max int, p_month_max int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'Asia/Seoul')::date; n int; m int; v uuid;
begin
  perform pg_advisory_xact_lock(420042);
  select count(*) into m from ai_usage where day >= date_trunc('month', d)::date;
  if m >= p_month_max then return jsonb_build_object('over', 'month'); end if;
  select count(*) into n from ai_usage where day = d and room_id = p_room;
  if n >= p_day_max then return jsonb_build_object('over', 'day'); end if;
  insert into ai_usage (room_id, member_id, day, model) values (p_room, p_member, d, p_model) returning id into v;
  return jsonb_build_object('id', v, 'left', p_day_max - n - 1);
end $$;
revoke execute on function ai_take(uuid, uuid, text, int, int) from public, anon, authenticated;
grant execute on function ai_take(uuid, uuid, text, int, int) to service_role;

-- 4) 읽기 통계에 어느 쪽이 읽었는지. 옛 앱은 이 칸을 보내지 않으므로 기본값 phone
alter table ocr_stats add column if not exists engine text not null default 'phone' check (engine in ('phone','ai'));

-- 5) 90일 정리 — 0020 의 함수에 ai_usage 만 추가(ocr_stats 는 방침대로 가족방 기록과 함께 보관)
create or replace function cleanup_old() returns jsonb
language plpgsql security definer set search_path = public, cron as $$
declare n_log int; n_sub int; n_inv int; n_rl int; n_card int; n_feed int; n_cron int; n_ai int;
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
  delete from ai_usage where created_at < now() - interval '90 days';
  get diagnostics n_ai = row_count;
  return jsonb_build_object('notification_log', n_log, 'push_subscriptions', n_sub, 'invites', n_inv, 'relink_codes', n_rl, 'care_card_links', n_card, 'calendar_feeds', n_feed, 'cron_runs', n_cron, 'ai_usage', n_ai);
end $$;
revoke execute on function cleanup_old() from public, anon, authenticated;   -- 0040 유지
