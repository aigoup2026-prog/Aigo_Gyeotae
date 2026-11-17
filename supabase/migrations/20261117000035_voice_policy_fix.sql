-- 곁에 목소리 저장소 권한 고침 (2026-11-17, 0034 바로 뒤)
-- 0034 의 `select r::text from my_room_ids() r` 는 r 이 '행'이라 "(uuid)" 처럼 괄호가 붙은 글자가 되어 폴더 이름과 맞지 않았다
-- → 브라우저 확인에서 가족 목소리 안부 올리기가 RLS 로 거부됨. 열 이름을 붙여 uuid 글자만 비교한다. 규칙 내용은 0034 그대로.
-- 추가(같은 날): 하위 질의 안의 name 이 members.name 으로 읽혀(members 에도 name 칸) 폴더 비교가 틀렸다 → 모두 objects.name 으로 적는다.
-- 적용 상태: 2026-11-17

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
