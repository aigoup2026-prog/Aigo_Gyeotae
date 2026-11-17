-- 곁에 목소리 녹음 (2026-11-17, ADR-020, voice-design.md, permissions.md '목소리 녹음' 줄)
-- 간병일지(care_notes)·안부(cheers)·마음 날씨 한 마디(minds)에 목소리 파일을 붙인다. 테이블 추가 없음.
-- 파일은 Storage 비공개 버킷 voices, 경로 <room_id>/<kind>/<uuid>.<ext> (kind: note | cheer | mind). 한 번에 1분, 90일 뒤 자동 삭제.
-- 적용 상태: 2026-11-17

-- 1) 칸
alter table care_notes add column if not exists voice_path text, add column if not exists voice_sec int check (voice_sec between 1 and 60);
alter table cheers     add column if not exists voice_path text, add column if not exists voice_sec int check (voice_sec between 1 and 60);
alter table minds      add column if not exists voice_path text, add column if not exists voice_sec int check (voice_sec between 1 and 60);

-- 2) 목소리만 있으면 글은 비어도 되게 (글 또는 목소리 중 하나는 있어야)
alter table care_notes drop constraint if exists care_notes_body_check;
alter table care_notes alter column body drop not null;
alter table care_notes drop constraint if exists care_notes_body_or_voice;
alter table care_notes add constraint care_notes_body_or_voice
  check ((body is null or length(body) between 1 and 500) and (body is not null or voice_path is not null));
alter table cheers alter column body drop not null;
alter table cheers drop constraint if exists cheers_body_or_voice;
alter table cheers add constraint cheers_body_or_voice check (coalesce(length(trim(body)), 0) > 0 or voice_path is not null);

-- 3) 마음 날씨 보기: 한 마디 글과 같은 규칙으로 목소리도 가림 ('보여 주기' 켠 날이거나 본인일 때만). 열은 끝에 붙여야 replace 가 돼요
create or replace view minds_shared as
  select id, room_id, member_id, day, v,
         case when share or member_id in (select id from members where user_id = auth.uid()) then note else null end as note,
         share, created_at,
         case when share or member_id in (select id from members where user_id = auth.uid()) then voice_path else null end as voice_path,
         case when share or member_id in (select id from members where user_id = auth.uid()) then voice_sec else null end as voice_sec
    from minds;
alter view minds_shared set (security_invoker = true);
grant select on minds_shared to authenticated;
revoke all on minds_shared from anon;

-- 4) 마음 날씨 알림: 한 마디(글) 또는 목소리를 나눌 때
create or replace function minds_push() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.share and (coalesce(new.note,'') <> '' or new.voice_path is not null)
     and (tg_op = 'INSERT' or coalesce(old.note,'') <> coalesce(new.note,'') or coalesce(old.voice_path,'') <> coalesce(new.voice_path,'') or not old.share) then
    perform notify_push('minds.insert', new.room_id,
      jsonb_build_object('id', new.id, 'member_id', new.member_id, 'day', new.day, 'v', new.v, 'note', left(coalesce(new.note,''), 120), 'voice_sec', new.voice_sec));
  end if;
  return new;
end $$;

-- 5) 저장소: 비공개 버킷 (파일 2MB 까지, 소리 형식만)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('voices', 'voices', false, 2097152, array['audio/webm','audio/mp4','audio/ogg','audio/mpeg','audio/aac','audio/x-m4a'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- 6) 저장소 권한 (permissions.md '목소리 녹음' 줄)
drop policy if exists voices_insert on storage.objects;
create policy voices_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'voices'
  and (storage.foldername(name))[1] in (select r::text from my_room_ids() r)
  and (
    ((storage.foldername(name))[2] = 'note'  and can_edit(((storage.foldername(name))[1])::uuid))
    or ((storage.foldername(name))[2] = 'cheer' and exists (select 1 from members m where m.user_id = auth.uid() and m.room_id::text = (storage.foldername(name))[1] and m.role <> 'primary'))
    or ((storage.foldername(name))[2] = 'mind'  and exists (select 1 from members m where m.user_id = auth.uid() and m.room_id::text = (storage.foldername(name))[1] and m.role = 'primary'))
  ));
drop policy if exists voices_select on storage.objects;
create policy voices_select on storage.objects for select to authenticated using (
  bucket_id = 'voices'
  and (storage.foldername(name))[1] in (select r::text from my_room_ids() r)
  and (
    (storage.foldername(name))[2] <> 'mind'
    or owner_id = auth.uid()::text
    or exists (select 1 from minds mi where mi.voice_path = storage.objects.name and mi.share)
  ));
drop policy if exists voices_delete on storage.objects;
create policy voices_delete on storage.objects for delete to authenticated using (bucket_id = 'voices' and owner_id = auth.uid()::text);

-- 7) 90일 정리: 매일 KST 04:20 에 Edge voice-cleanup 을 부른다 (파일은 Storage API 로 지워야 해서 함수가 지움)
create or replace function voice_cleanup() returns void
language plpgsql security definer set search_path = public, net, vault as $$
declare v_secret text;
begin
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'push_hook_secret' limit 1;
  if v_secret is null then raise warning 'push_hook_secret 이 없어 목소리 정리를 건너뛰었어요'; return; end if;
  perform net.http_post(
    url := replace(push_hook_url(), '/send-push', '/voice-cleanup'),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', v_secret),
    body := jsonb_build_object('days', 90),
    timeout_milliseconds := 20000);
end $$;
revoke all on function voice_cleanup() from public;
select cron.unschedule(jobid) from cron.job where jobname = 'voice-cleanup';
select cron.schedule('voice-cleanup', '20 19 * * *', $$ select voice_cleanup() $$);   -- UTC 19:20 = KST 04:20
