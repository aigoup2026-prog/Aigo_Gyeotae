-- 곁에 목소리 저장소 권한 고침 2 (2026-11-17): 0035 의 name → objects.name 고침을 실제로 적용 (0035 는 고치기 전에 이미 적용됨)

drop policy if exists voices_insert on storage.objects;
create policy voices_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'voices'
  and (storage.foldername(objects.name))[1] in (select t.rid::text from my_room_ids() as t(rid))
  and (
    ((storage.foldername(objects.name))[2] = 'note'  and can_edit(((storage.foldername(objects.name))[1])::uuid))
    or ((storage.foldername(objects.name))[2] = 'cheer' and exists (select 1 from members m where m.user_id = auth.uid() and m.room_id::text = (storage.foldername(objects.name))[1] and m.role <> 'primary'))
    or ((storage.foldername(objects.name))[2] = 'mind'  and exists (select 1 from members m where m.user_id = auth.uid() and m.room_id::text = (storage.foldername(objects.name))[1] and m.role = 'primary'))
  ));
drop policy if exists voices_select on storage.objects;
create policy voices_select on storage.objects for select to authenticated using (
  bucket_id = 'voices'
  and (storage.foldername(objects.name))[1] in (select t.rid::text from my_room_ids() as t(rid))
  and (
    (storage.foldername(objects.name))[2] <> 'mind'
    or owner_id = auth.uid()::text
    or exists (select 1 from minds mi where mi.voice_path = storage.objects.name and mi.share)
  ));
