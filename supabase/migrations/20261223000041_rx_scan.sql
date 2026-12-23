-- 0041 처방전·소견서 찍기 B안 (2026-12-23 사용자 확인, rx-design.md §4). 사진·읽은 글은 어디에도 저장하지 않는다.
-- 약=care_card.meds 셋째 칸, 진단=patient_profiles.dx, 일정=tasks (새 표 아님). 새 표 2개: 동의 기록·읽기 통계(숫자만).
-- 권한은 permissions.md 두 줄. 90일 정리는 아직(cleanup_old 고칠 때 0040 권한 회수 유지).

-- 1) 동의 기록 — 사람마다·종류마다·버전마다 한 줄. 고치기·지우기 정책 없음(기록)
create table if not exists consents (
  id         uuid primary key default gen_random_uuid(),
  room_id    uuid not null references rooms(id) on delete cascade,
  member_id  uuid not null references members(id) on delete cascade,
  kind       text not null check (kind in ('rx_privacy','rx_health')),
  version    text not null check (length(version) <= 20),
  agreed_at  timestamptz not null default now(),
  unique (room_id, member_id, kind, version)
);
alter table consents enable row level security;
drop policy if exists consents_select on consents;
create policy consents_select on consents for select to authenticated
  using (room_id in (select my_room_ids()));
drop policy if exists consents_insert on consents;
create policy consents_insert on consents for insert to authenticated
  with check (can_edit(room_id)
    and exists (select 1 from members m where m.id = consents.member_id and m.room_id = consents.room_id and m.user_id = auth.uid()));
revoke all on consents from anon;
revoke all on consents from authenticated;   -- Supabase 기본 권한(고치기·지우기 등)을 걷고 필요한 것만
grant select, insert on consents to authenticated;

-- 2) 읽기 통계 — 파일럿 정확도 확인용. 앱에서는 넣기만, 보기는 운영자 함수(ops_*)로만
create table if not exists ocr_stats (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references rooms(id) on delete cascade,
  kind        text not null check (kind in ('rx','op')),
  items       int  not null default 0 check (items between 0 and 50),        -- 찾은 줄(약·코드) 수
  name_fixed  int  not null default 0 check (name_fixed between 0 and 50),   -- 노란 상자에서 사람이 고른 수
  num_fixed   int  not null default 0 check (num_fixed between 0 and 50),    -- 빨간 칸을 고친 수
  dropped     int  not null default 0 check (dropped between 0 and 50),      -- 체크를 끈 수
  saved       boolean not null default false,                                -- 넣기까지 갔나(닫으면 false)
  read_ms     int  check (read_ms is null or read_ms between 0 and 600000),
  created_at  timestamptz not null default now()
);
alter table ocr_stats enable row level security;
drop policy if exists ocr_stats_insert on ocr_stats;
create policy ocr_stats_insert on ocr_stats for insert to authenticated with check (can_edit(room_id));
revoke all on ocr_stats from anon;
revoke all on ocr_stats from authenticated;
grant insert on ocr_stats to authenticated;
-- (select 정책 없음 = 앱에서 못 읽음. 90일 정리는 cleanup_old 에 한 줄 추가 — 함수 고칠 때 0040 권한 회수 유지)
