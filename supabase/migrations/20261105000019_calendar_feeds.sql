-- 곁에 — 캘린더 연동(밀어내기) 구독 주소 코드 (calendar-feed-design.md, 사용자 결정 2026-11-06)
-- 가족방당 유효한 주소 하나. 코드 테이블은 초대·카드 링크처럼 Edge Function(service_role)만 읽는다: RLS 켜고 정책 없음 + 권한 회수.
-- 내보내는 것은 날짜와 종류([곁에] 할 일·당번·쉬는 날)뿐 — 이름·약·내용은 나가지 않는다(결정 5).
-- 적용 상태: 2026-11-06
create table if not exists calendar_feeds (
  id              uuid primary key default gen_random_uuid(),
  room_id         uuid not null references rooms(id) on delete cascade,
  code            text not null unique,                   -- 24자 소문자·숫자
  created_by      uuid references members(id),
  created_at      timestamptz not null default now(),
  revoked_at      timestamptz,                            -- 다시 만들기·끄기 때 기록. null = 유효
  last_fetched_at timestamptz,                            -- 캘린더 앱이 마지막으로 읽은 때 ("왜 안 보이지" 안내용)
  fetch_count     int not null default 0
);
create unique index if not exists calendar_feeds_one_active on calendar_feeds(room_id) where revoked_at is null;
alter table calendar_feeds enable row level security;    -- 정책 없음
revoke all on calendar_feeds from anon, authenticated;

-- 정리 cron(2-9)에 추가: 철회된 지 30일 지난 주소 행 삭제
create or replace function cleanup_old() returns jsonb
language plpgsql security definer set search_path = public as $$
declare n_log int; n_sub int; n_inv int; n_rl int; n_card int; n_feed int;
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
  return jsonb_build_object('notification_log', n_log, 'push_subscriptions', n_sub, 'invites', n_inv, 'relink_codes', n_rl, 'care_card_links', n_card, 'calendar_feeds', n_feed);
end $$;
revoke all on function cleanup_old() from public;
