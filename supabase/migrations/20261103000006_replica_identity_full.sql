-- 곁에 1차 — Realtime용 replica identity
-- 이유: RLS가 있는 테이블의 UPDATE/DELETE 이벤트는 기본(replica identity default)이면 old 행에 PK만 담겨
--       room_id 필터와 RLS 검사에 걸리지 못해 가족 폰에 전달되지 않는다. full이면 전체 행이 담긴다.
alter table tasks         replica identity full;
alter table task_done     replica identity full;
alter table moods         replica identity full;
alter table sos           replica identity full;
alter table members       replica identity full;
alter table slots         replica identity full;
alter table care_card     replica identity full;
alter table cheers        replica identity full;
alter table rest_requests replica identity full;
alter table rooms         replica identity full;
