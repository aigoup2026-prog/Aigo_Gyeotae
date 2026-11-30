-- 곁에 예약 작업·알림 함수 권한 막기 (2026-11-30, 사용자 '진행' — 점검에서 발견)
-- 문제: Supabase 는 public 스키마의 새 함수에 anon·authenticated 실행 권한을 기본으로 줘서, 'revoke … from public' 만 한
--       예약 작업·알림 함수를 공개 앱 키로 누구나 부를 수 있었다(예: push_no_news(2) 로 모든 가족에게 가짜 '밤 10시 무소식' 알림,
--       notify_push 로 가짜 '도와주세요' 알림).
-- 순서가 중요: 표 7개의 알림 연결 함수(trg_*_push)가 '저장한 사람 권한'으로 notify_push 를 부르고 있어서, 그대로 막으면
--       그 표들의 저장이 '권한 없음'으로 실패한다 → 먼저 연결 함수를 서버 권한(security definer)으로 바꾼 뒤 막는다.
--       연결 함수는 NEW 행을 넘기기만 해서(다른 표 조회·auth.uid() 없음) 동작은 같다.
-- 되돌리기(문제 생기면): grant execute on function notify_push(text, uuid, jsonb), push_due_alarms(), push_no_news(integer),
--       push_daily_expiry(), roll_day(), cleanup_old(), voice_cleanup(), push_hook_url() to anon, authenticated;

-- 1) 알림 연결 함수 7개 → 서버 권한 (앞으로 고칠 때도 security definer 를 꼭 유지할 것 — agent-notes §2)
alter function trg_sos_push()     security definer set search_path = public;
alter function trg_moods_push()   security definer set search_path = public;
alter function trg_tasks_push()   security definer set search_path = public;
alter function trg_members_push() security definer set search_path = public;
alter function trg_slots_push()   security definer set search_path = public;
alter function trg_cheers_push()  security definer set search_path = public;
alter function trg_rest_push()    security definer set search_path = public;

-- 2) 예약 작업(pg_cron = postgres)·알림 함수는 앱 사용자가 못 부르게
revoke execute on function notify_push(text, uuid, jsonb) from public, anon, authenticated;
revoke execute on function push_due_alarms()             from public, anon, authenticated;
revoke execute on function push_no_news(integer)         from public, anon, authenticated;
revoke execute on function push_daily_expiry()           from public, anon, authenticated;
revoke execute on function roll_day()                    from public, anon, authenticated;
revoke execute on function cleanup_old()                 from public, anon, authenticated;
revoke execute on function voice_cleanup()               from public, anon, authenticated;
revoke execute on function push_hook_url()               from public, anon, authenticated;
