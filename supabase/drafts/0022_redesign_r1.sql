-- ┌─────────────────────────────────────────────────────────────────────────┐
-- │ 초안 · 아직 적용하지 않음 (2026-11-11). 개편 R1(redesign.md §3) 데이터 변경.      │
-- │ 적용할 때 supabase/migrations/20261111000022_redesign_r1.sql 로 옮기고,        │
-- │ permissions.md 표를 먼저 고친 뒤(§8) 실행한다. 순서: 이 파일 → send-push 배포.  │
-- └─────────────────────────────────────────────────────────────────────────┘

-- 1) 할 일: 종류·시간대·루틴 끄기 ----------------------------------------------
alter table tasks
  add column if not exists kind   text not null default 'etc'
    check (kind in ('med','meal','walk','hosp','sleep','etc')),
  add column if not exists slot   text
    check (slot in ('morning','noon','evening')),
  add column if not exists paused boolean not null default false;   -- 루틴 설정에서 끈 항목 (오늘 화면·알림에서 제외)

-- 기존 행 채우기: 약 알림이 있던 본인 약 → med, 나머지 → etc. 시간대는 alarm_at 으로 배정(05–10 아침, 11–15 점심, 16– 저녁)
update tasks set kind = 'med' where self and alarm_at is not null;
update tasks set slot = case
  when alarm_at is null then null
  when alarm_at < time '11:00' then 'morning'
  when alarm_at < time '16:00' then 'noon'
  else 'evening' end
where slot is null;

-- 2) 돌봄일기 ---------------------------------------------------------------
create table if not exists diaries (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references rooms(id) on delete cascade,
  member_id   uuid not null references members(id),            -- 쓴 사람
  day         date not null,                                   -- KST (클라이언트가 isoDay(0)으로 보냄; 서버 검사는 아래 트리거)
  score       int  not null check (score between 1 and 5),     -- 1 매우 안 좋음 … 5 매우 좋음
  body        text not null default '',
  carer_mood  text check (carer_mood in ('good','bad')),       -- 간병인 본인 상태(좋아요/안 좋아요), 건너뛰면 null
  created_at  timestamptz not null default now()
);
create index if not exists diaries_room_day_idx on diaries(room_id, day desc, created_at desc);

create table if not exists diary_reads (
  diary_id    uuid not null references diaries(id) on delete cascade,
  member_id   uuid not null references members(id) on delete cascade,
  read_at     timestamptz not null default now(),
  primary key (diary_id, member_id)
);

-- 3) RLS (permissions.md §8 표와 같아야 한다) -------------------------------------
alter table diaries enable row level security;
alter table diary_reads enable row level security;

-- 보기: 같은 방 구성원 전원 (만료된 일일 도우미 제외는 my_room_ids 가 처리)
create policy diaries_select on diaries for select
  using (room_id in (select my_room_ids()));
-- 쓰기: 편집 역할(주 간병인·주 관리자·가족), 자기 member_id 로만
create policy diaries_insert on diaries for insert
  with check (can_edit(room_id) and member_id in (select id from members where user_id = auth.uid() and room_id = diaries.room_id));
-- 고치기·지우기: 쓴 사람 본인만 (당일만: 트리거로 제한)
create policy diaries_update on diaries for update
  using (member_id in (select id from members where user_id = auth.uid()));
create policy diaries_delete on diaries for delete
  using (member_id in (select id from members where user_id = auth.uid()));

create policy diary_reads_select on diary_reads for select
  using (diary_id in (select id from diaries where room_id in (select my_room_ids())));
create policy diary_reads_insert on diary_reads for insert
  with check (member_id in (select id from members where user_id = auth.uid()));

-- 당일(KST)만 고칠 수 있게
create or replace function diaries_same_day_only() returns trigger
language plpgsql as $$
begin
  if new.day <> (now() at time zone 'Asia/Seoul')::date then
    raise exception '오늘 일기만 고칠 수 있어요';
  end if;
  return new;
end $$;
drop trigger if exists diaries_same_day_only on diaries;
create trigger diaries_same_day_only before update on diaries
  for each row execute function diaries_same_day_only();

-- 4) 알림 트리거: 일기 → 쓴 사람 제외 전원 (send-push 'diary.insert') ------------------
create or replace function diaries_push() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform notify_push('diary.insert', new.room_id,
    jsonb_build_object('id', new.id, 'member_id', new.member_id, 'day', new.day,
                       'score', new.score, 'body', left(new.body, 120), 'carer_mood', new.carer_mood));
  return new;
end $$;
drop trigger if exists diaries_push on diaries;
create trigger diaries_push after insert on diaries
  for each row execute function diaries_push();

-- 5) 무소식 기준을 '오늘 일기 없음'으로 (0016 함수 수정: moods → diaries, sos 조건 제거) ---
-- ※ 적용 시 0016의 push_no_news(p_stage int) 본문에서 moods 조건을 아래로 바꾸고 sos 조건은 지운다.
--    and not exists (select 1 from diaries d where d.room_id = rooms.id and d.day = today)

-- 6) 도와주세요 cron 중지 (테이블·함수는 보존) ------------------------------------
-- select cron.unschedule('sos-no-response');

-- 7) Realtime: diaries 를 발행 목록에 추가 (supabase_realtime publication) -----------
-- alter publication supabase_realtime add table diaries;
