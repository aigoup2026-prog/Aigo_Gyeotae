-- 2026-11-14 적용 (v3 연동 3단계, 사용자 허가): 간병일지·엄마 화면 글자 크기·"가족에게 요즘 마음 말하기"
-- permissions.md 표에 줄 추가. 특이사항(care_notes, 0024)은 화면에서 빠지고 간병일지로 이어 쓴다.

-- 1) 간병일지 = care_notes 에 날짜(KST)와 고친 시각. 한 사람이 하루 한 편(v3 diaryToday), 다시 쓰면 고치기
alter table care_notes add column if not exists day date not null default ((now() at time zone 'Asia/Seoul')::date);
alter table care_notes add column if not exists updated_at timestamptz;
create unique index if not exists care_notes_one_per_day on care_notes (room_id, member_id, day);
drop policy if exists care_notes_update on care_notes;
create policy care_notes_update on care_notes for update
  using (member_id in (select id from members where user_id = auth.uid()))
  with check (member_id in (select id from members where user_id = auth.uid()) and can_edit(room_id));

-- 2) 엄마(주 간병인) 화면 글자 크기: 가족방에 하나. 주 간병인·가족이 바꾸면(rooms_update: primary·admin) 엄마 폰에 반영
alter table rooms add column if not exists big boolean not null default false;

-- 3) 가족에게 요즘 마음 말하기: 주 간병인만, 하루 한 번(send-push dedupe 가 record.id 로 막음) → 가족 전원 푸시
create or replace function mind_tell(p_room uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare today date := (now() at time zone 'Asia/Seoul')::date;
begin
  if my_role(p_room) is distinct from 'primary' then return false; end if;
  perform notify_push('mind.tell', p_room, jsonb_build_object('id', p_room::text || ':' || today::text, 'day', today));
  return true;
end $$;
revoke all on function mind_tell(uuid) from public, anon;
grant execute on function mind_tell(uuid) to authenticated;

-- 4) rooms 실시간: 가족이 바꾼 엄마 글자 크기가 엄마 폰에 바로 반영되게(적용 중 발견 — rooms 가 publication 에 없어 db.js 의 rooms 채널이 이벤트를 못 받았음). 읽기는 rooms_select RLS 그대로
alter publication supabase_realtime add table rooms;
