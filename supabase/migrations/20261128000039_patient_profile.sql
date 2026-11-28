-- 곁에 돌보시는 분 프로필 (2026-11-28, 팀 시연판 gyeote_demo.html 화면, ADR-023, permissions.md '돌보시는 분 프로필' 줄)
-- 가족방마다 한 장. 칸은 모두 선택. 건강 칸(진단·알레르기·혈액형)은 처음 저장 때 화면에서 따로 동의 → consent_at·consent_by.
-- 사진은 Storage photos 버킷 <room_id>/profile/<uuid>.jpg (0038 버킷에 경로만 추가).

-- 1) 표
create table if not exists patient_profiles (
  room_id     uuid primary key references rooms(id) on delete cascade,
  birth       date,
  sex         text check (sex is null or sex in ('남','여')),
  blood       text check (blood is null or length(blood) <= 20),
  hw          text check (hw is null or length(hw) <= 40),        -- 키 · 몸무게
  grade       text check (grade is null or length(grade) <= 40),  -- 장기요양등급(적어 둔 그대로. 쉼 자격은 rooms.grade 를 그대로 씀)
  dx          text check (dx is null or length(dx) <= 200),       -- 진단 · 지병
  allergy     text check (allergy is null or length(allergy) <= 200),
  hosp        text check (hosp is null or length(hosp) <= 200),   -- 다니는 병원
  ins         text check (ins is null or length(ins) <= 60),      -- 건강보험
  note        text check (note is null or length(note) <= 300),   -- 기억해 둘 점
  photo_path  text,
  consent_at  timestamptz,                                         -- 건강 칸 따로 동의
  consent_by  uuid references members(id) on delete set null,
  updated_at  timestamptz not null default now(),
  updated_by  uuid references members(id) on delete set null
);
alter table patient_profiles enable row level security;
-- 보기: 같은 가족방 전원 / 넣기·고치기: 편집 역할(주 간병인·가족) / 지우기 정책 없음(가족방이 지워질 때만 함께)
drop policy if exists patient_profiles_select on patient_profiles;
create policy patient_profiles_select on patient_profiles for select to authenticated using (room_id in (select my_room_ids()));
drop policy if exists patient_profiles_insert on patient_profiles;
create policy patient_profiles_insert on patient_profiles for insert to authenticated with check (can_edit(room_id));
drop policy if exists patient_profiles_update on patient_profiles;
create policy patient_profiles_update on patient_profiles for update to authenticated using (can_edit(room_id)) with check (can_edit(room_id));
revoke all on patient_profiles from anon;
grant select, insert, update on patient_profiles to authenticated;

-- 건강 칸이 있는데 동의 기록이 없으면 저장하지 않아요 (앱이 동의 없이 보내는 실수를 서버에서 한 번 더 막기)
alter table patient_profiles drop constraint if exists patient_profiles_health_consent;
alter table patient_profiles add constraint patient_profiles_health_consent
  check ((dx is null and allergy is null and blood is null) or consent_at is not null);

alter publication supabase_realtime add table patient_profiles;
alter table patient_profiles replica identity full;

-- 2) 사진 경로 추가: photos 버킷에 <room>/profile/ (0038 정책을 갈아 끼움 — 마음 날씨 규칙은 그대로)
drop policy if exists photos_insert on storage.objects;
create policy photos_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'photos'
  and (storage.foldername(objects.name))[1] in (select t.rid::text from my_room_ids() as t(rid))
  and (
    ((storage.foldername(objects.name))[2] = 'mind'
      and exists (select 1 from members m where m.user_id = auth.uid() and m.room_id::text = (storage.foldername(objects.name))[1] and m.role = 'primary'))
    or ((storage.foldername(objects.name))[2] = 'profile' and can_edit(((storage.foldername(objects.name))[1])::uuid))
  ));
drop policy if exists photos_select on storage.objects;
create policy photos_select on storage.objects for select to authenticated using (
  bucket_id = 'photos'
  and (storage.foldername(objects.name))[1] in (select t.rid::text from my_room_ids() as t(rid))
  and (
    (storage.foldername(objects.name))[2] = 'profile'
    or owner_id = auth.uid()::text
    or exists (select 1 from minds mi where mi.photo_path = storage.objects.name and mi.share)
  ));
-- photos_delete(올린 본인) 는 0038 그대로
