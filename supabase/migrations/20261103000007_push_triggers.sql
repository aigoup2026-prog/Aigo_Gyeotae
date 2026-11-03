-- 곁에 1차 — 즉시 알림 트리거 (design.md §4 "즉시 알림")
-- 기록이 생기면 DB가 pg_net 으로 Edge Function send-push 를 부른다. 클라이언트는 send-push 를 직접 부르지 않는다.
-- 비밀값: Vault 의 push_hook_secret (이 파일에는 넣지 않는다. 적용 뒤 한 번만 별도로 넣는다:
--         select vault.create_secret('<값>', 'push_hook_secret');  — .env 의 PUSH_HOOK_SECRET 과 같은 값)
-- 적용 상태: 2026-11-03

create extension if not exists pg_net;

-- 함수 주소. 프로젝트 전용 값이라 여기 적는다 (공개 정보)
create or replace function push_hook_url() returns text language sql immutable as $$
  select 'https://iopooykizpovoofzejbn.supabase.co/functions/v1/send-push'
$$;

-- send-push 호출. Vault 를 읽어야 하므로 security definer
create or replace function notify_push(p_event text, p_room uuid, p_record jsonb)
returns void language plpgsql security definer set search_path = public, net, vault as $$
declare
  v_secret text;
begin
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'push_hook_secret' limit 1;
  if v_secret is null then
    raise warning 'push_hook_secret 이 Vault 에 없어 알림을 보내지 않았어요 (%)', p_event;
    return;
  end if;
  perform net.http_post(
    url := push_hook_url(),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', v_secret),
    body := jsonb_build_object('event', p_event, 'room_id', p_room, 'record', p_record),
    timeout_milliseconds := 8000
  );
end $$;
revoke all on function notify_push(text, uuid, jsonb) from public;

-- 도와주세요: 새로 생기면 가족·도우미에게, 확인되면 주 간병인에게
create or replace function trg_sos_push() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    perform notify_push('sos.insert', new.room_id, to_jsonb(new));
  elsif tg_op = 'UPDATE' and old.acked_by is null and new.acked_by is not null then
    perform notify_push('sos.ack', new.room_id, to_jsonb(new));
  end if;
  return new;
end $$;
drop trigger if exists sos_push on sos;
create trigger sos_push after insert or update on sos for each row execute function trg_sos_push();

-- 오늘 기분: 가족·도우미에게
create or replace function trg_moods_push() returns trigger language plpgsql as $$
begin
  perform notify_push('moods.insert', new.room_id, to_jsonb(new));
  return new;
end $$;
drop trigger if exists moods_push on moods;
create trigger moods_push after insert on moods for each row execute function trg_moods_push();

-- 부탁하기 → 가족·도우미, 맡았어요 → 주 간병인
create or replace function trg_tasks_push() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' and new.ask_status = 'asked' then
    perform notify_push('tasks.asked', new.room_id, to_jsonb(new));
  elsif tg_op = 'UPDATE' and old.ask_status is distinct from new.ask_status then
    if new.ask_status = 'asked' then perform notify_push('tasks.asked', new.room_id, to_jsonb(new));
    elsif new.ask_status = 'taken' then perform notify_push('tasks.taken', new.room_id, to_jsonb(new));
    end if;
  end if;
  return new;
end $$;
drop trigger if exists tasks_push on tasks;
create trigger tasks_push after insert or update on tasks for each row execute function trg_tasks_push();

-- 새 구성원(가족·도우미) → 주 간병인
create or replace function trg_members_push() returns trigger language plpgsql as $$
begin
  if new.role <> 'primary' and new.user_id is not null then
    perform notify_push('members.insert', new.room_id, to_jsonb(new));
  end if;
  return new;
end $$;
drop trigger if exists members_push on members;
create trigger members_push after insert on members for each row execute function trg_members_push();
