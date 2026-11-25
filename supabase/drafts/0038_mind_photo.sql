-- 곁에 마음 날씨 사진 (초안, 2026-11-25 — 아직 적용 안 함. photo-design.md, ADR-022 제안)
-- 주 간병인이 오늘 마음 날씨에 사진 한 장을 붙여 가족에게 보낸다. 테이블 추가 없음, minds 에 칸 하나.
-- 파일은 Storage 비공개 버킷 photos, 경로 <room_id>/mind/<uuid>.jpg. 하루 한 장(바꾸면 덮어씀), 90일 뒤 자동 삭제.
-- 적용 전 확인: ① Storage 버킷 추가(1차 제외 목록 예외 확장) ② 칸·저장소 권한 ③ 개인정보처리방침 문장 ④ 알림 문구
-- 적용 방법: supabase/migrations/20261125000038_mind_photo.sql 로 옮긴 뒤 dbtool apply. voice-cleanup Edge 도 같이 배포(photo-design.md §3)

-- 1) 칸
alter table minds add column if not exists photo_path text;

-- 2) 마음 날씨 보기: 사진도 한 마디·목소리와 같은 규칙으로 가림 ('보여 주기' 켠 날이거나 본인일 때만). 열은 끝에 붙여야 replace 가 돼요
create or replace view minds_shared as
  select id, room_id, member_id, day, v,
         case when share or member_id in (select id from members where user_id = auth.uid()) then note else null end as note,
         share, created_at,
         case when share or member_id in (select id from members where user_id = auth.uid()) then voice_path else null end as voice_path,
         case when share or member_id in (select id from members where user_id = auth.uid()) then voice_sec else null end as voice_sec,
         case when share or member_id in (select id from members where user_id = auth.uid()) then photo_path else null end as photo_path
    from minds;
alter view minds_shared set (security_invoker = true);
grant select on minds_shared to authenticated;
revoke all on minds_shared from anon;

-- 3) 마음 날씨 알림
--    · 사진이 새로 붙거나 바뀌면 'minds.photo' (한 마디가 같이 있으면 그 문구도 담아 한 번만). 알림 기록 중복 막기 열쇠가
--      '이벤트:행id:day:받는사람' 이라 하루 한 번만 가는데, 사진은 나중에(쉼 탭 B) 붙을 수 있어 day 에 사진 파일 이름을 붙여 따로 센다
--    · 그 밖에 한 마디·목소리를 나눌 때는 지금처럼 'minds.insert'
create or replace function minds_push() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_photo_new boolean;
begin
  if not new.share then return new; end if;
  v_photo_new := new.photo_path is not null and (tg_op = 'INSERT' or coalesce(old.photo_path,'') <> new.photo_path or not old.share);
  if v_photo_new then
    perform notify_push('minds.photo', new.room_id,
      jsonb_build_object('id', new.id, 'member_id', new.member_id, 'day', new.day::text || ':' || split_part(new.photo_path, '/', 3),
                         'v', new.v, 'note', left(coalesce(new.note,''), 120), 'voice_sec', new.voice_sec, 'photo_path', new.photo_path));
  elsif (coalesce(new.note,'') <> '' or new.voice_path is not null)
     and (tg_op = 'INSERT' or coalesce(old.note,'') <> coalesce(new.note,'') or coalesce(old.voice_path,'') <> coalesce(new.voice_path,'') or not old.share) then
    perform notify_push('minds.insert', new.room_id,
      jsonb_build_object('id', new.id, 'member_id', new.member_id, 'day', new.day, 'v', new.v, 'note', left(coalesce(new.note,''), 120), 'voice_sec', new.voice_sec));
  end if;
  return new;
end $$;

-- 4) 저장소: 비공개 버킷 (파일 3MB 까지, 사진 형식만. 앱이 올리기 전에 긴 쪽 1280px JPEG 로 줄여서 보통 0.2~0.5MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 3145728, array['image/jpeg','image/webp','image/png'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- 5) 저장소 권한 (permissions.md '마음 날씨 사진' 줄). 0036 에서 겪은 대로 name 은 objects.name, my_room_ids() 는 as t(rid)
drop policy if exists photos_insert on storage.objects;
create policy photos_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'photos'
  and (storage.foldername(objects.name))[1] in (select t.rid::text from my_room_ids() as t(rid))
  and (storage.foldername(objects.name))[2] = 'mind'
  and exists (select 1 from members m where m.user_id = auth.uid() and m.room_id::text = (storage.foldername(objects.name))[1] and m.role = 'primary'));
drop policy if exists photos_select on storage.objects;
create policy photos_select on storage.objects for select to authenticated using (
  bucket_id = 'photos'
  and (storage.foldername(objects.name))[1] in (select t.rid::text from my_room_ids() as t(rid))
  and (owner_id = auth.uid()::text
       or exists (select 1 from minds mi where mi.photo_path = storage.objects.name and mi.share)));
drop policy if exists photos_delete on storage.objects;
create policy photos_delete on storage.objects for delete to authenticated using (bucket_id = 'photos' and owner_id = auth.uid()::text);

-- 6) 90일 정리: 새 예약 작업 없이 기존 voice-cleanup(매일 KST 04:20)이 minds.photo_path 도 지운다 (Edge 함수 수정, photo-design.md §3)
