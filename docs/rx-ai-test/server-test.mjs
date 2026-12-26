/* 서버 초안 시험(진짜 서버·GPT 를 부르지 않아요): node docs/rx-ai-test/server-test.mjs <pglite 가 깔린 폴더>
   0042 초안 SQL 을 이 컴퓨터 안 Postgres(PGlite)에 넣고 권한·횟수 제한을, rx-read/core.ts 로 막는 순서와 답 검사를 봐요 */
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL, fileURLToPath } from 'node:url';
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), rd = f => fs.readFileSync(path.join(R, f), 'utf8');
const { PGlite } = await import(pathToFileURL(path.join(process.argv[2], 'node_modules/@electric-sql/pglite/dist/index.js')));
const { handle, badImage, cleanRows } = await import(pathToFileURL(path.join(R, 'supabase/functions/rx-read/core.ts')));
let pass = 0, fail = 0; const ok = (n, c, d) => { c ? pass++ : fail++; if (!c) console.log('실패:', n, d === undefined ? '' : JSON.stringify(d)); };
console.log = (l => (...a) => /"at":"rx-read"/.test(String(a[0])) ? logs.push(a[0]) : l(...a))(console.log); const logs = [];

const db = new PGlite(), grab = (f, re) => { const m = rd(f).match(re); if (!m) throw Error('못 찾음 ' + re); return m[0]; };
await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create schema cron; grant usage on schema auth to authenticated, anon;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid', true), '')::uuid $$;
  create table rooms(id uuid primary key default gen_random_uuid()); create table members(id uuid primary key default gen_random_uuid(), room_id uuid references rooms on delete cascade, user_id uuid, role text, expires_at timestamptz);
  grant select on members to authenticated;
  create table notification_log(sent_at timestamptz); create table push_subscriptions(dead_at timestamptz); create table invites(expires_at timestamptz); create table relink_codes(expires_at timestamptz); create table care_card_links(expires_at timestamptz); create table calendar_feeds(revoked_at timestamptz); create table cron.job_run_details(end_time timestamptz);
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`);
const r5 = 'supabase/migrations/20261105000018_roles5.sql';
for (const f of ['my_room_ids', 'my_role', 'can_edit']) await db.exec(grab(r5, new RegExp('create or replace function ' + f + '\\([\\s\\S]*?\\n\\$\\$;')));
await db.exec(rd('supabase/migrations/20261223000041_rx_scan.sql')); await db.exec(rd('supabase/migrations/20261227000042_rx_ai.sql')); await db.exec(rd('supabase/migrations/20261227000042_rx_ai.sql')); ok('SQL 두 번 넣어도 됨', true);

const U = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`, q = async (s, p) => (await db.query(s, p)).rows, [ra, rb] = (await q('insert into rooms default values returning id').then(async a => [...a, ...await q('insert into rooms default values returning id')])).map(x => x.id);
const mem = async (r, u, role, exp) => (await q('insert into members(room_id,user_id,role,expires_at) values($1,$2,$3,$4) returning id', [r, U(u), role, exp || null]))[0].id;
const A = await mem(ra, 1, 'primary'), A2 = await mem(ra, 2, 'admin'), H = await mem(ra, 3, 'helper'), X = await mem(ra, 4, 'family', '2020-01-01'), B = await mem(rb, 5, 'primary');
const as = async (role, u, s, p) => { try { return await db.transaction(async t => { await t.query(`select set_config('t.uid',$1,true)`, [u ? U(u) : '']); await t.exec('set local role ' + role); return (await t.query(s, p)).rows; }); } catch (e) { return 'X ' + e.message; } };
const bad = r => { if (typeof r === 'string') why.add(r.slice(2, 70)); return typeof r === 'string'; }, why = new Set(), INS = 'insert into ai_consents(room_id,member_id,version,agreed) values($1,$2,$3,$4)';
ok('본인 동의 넣기', !bad(await as('authenticated', 1, INS, [ra, A, 'v1', true])));
ok('남의 이름으로 동의 막힘', bad(await as('authenticated', 1, INS, [ra, A2, 'v1', true])));
ok('다른 방에 동의 막힘', bad(await as('authenticated', 5, INS, [ra, B, 'v1', true])));
ok('도우미 동의 막힘', bad(await as('authenticated', 3, INS, [ra, H, 'v1', true]))); ok('기간 끝난 사람 막힘', bad(await as('authenticated', 4, INS, [ra, X, 'v1', true]))); ok('로그인 안 한 사람 막힘', bad(await as('anon', 0, INS, [ra, A, 'v1', true])));
ok('시각 꾸미기 막힘', bad(await as('authenticated', 1, `insert into ai_consents(room_id,member_id,version,agreed,at) values($1,$2,'v1',true,'2099-01-01')`, [ra, A])));
ok('동의 고치기 막힘', bad(await as('authenticated', 1, 'update ai_consents set agreed=true'))); ok('동의 지우기 막힘', bad(await as('authenticated', 1, 'delete from ai_consents')));
ok('같은 방 동의 보임', (await as('authenticated', 2, 'select * from ai_consents')).length === 1); ok('다른 방 동의 안 보임', (await as('authenticated', 5, 'select * from ai_consents')).length === 0);
for (const role of ['anon', 'authenticated']) { ok(role + ' 횟수 표 못 봄', bad(await as(role, 1, 'select * from ai_usage'))); ok(role + ' 횟수 함수 못 부름', bad(await as(role, 1, `select ai_take($1,$2,'m',10,300)`, [ra, A]))); ok(role + ' 정리 함수 못 부름', bad(await as(role, 1, 'select cleanup_old()'))); }
ok('옛 앱 통계 넣기 그대로', !bad(await as('authenticated', 1, `insert into ocr_stats(room_id,kind) values($1,'rx')`, [ra]))); ok('통계 기본값 phone', (await q('select engine from ocr_stats'))[0].engine === 'phone');

const store = { member: async u => (await q('select id,room_id,role,expires_at from members where user_id=$1', [u]))[0] || null,
  consent: async m => (await q('select version,agreed from ai_consents where member_id=$1 order by at desc limit 1', [m]))[0] || null,
  take: async (r, m, md, d, mo) => (await as('service_role', 0, 'select ai_take($1,$2,$3,$4,$5) j', [r, m, md, d, mo]))[0].j,
  done: async (id, v) => { const r = await as('service_role', 0, 'update ai_usage set ok=$2,in_tokens=$3,out_tokens=$4,ms=$5 where id=$1', [id, v.ok, v.in_tokens, v.out_tokens, v.ms]); if (bad(r)) throw Error(r); } };
const env = { on: true, rooms: [ra], key: 'K-SECRET', model: 'openai/gpt-4.1-mini', provider: 'openai', version: 'v1', dayMax: 3, monthMax: 5 }, img = fs.readFileSync(path.join(R, 'docs/rx-ai-test/out/00.jpg')).toString('base64');
let calls = 0, sent; const reply = (o, st = 200) => async (u, i) => { calls++; sent = JSON.parse(i.body); return new Response(JSON.stringify(o), { status: st }); };
const good = { choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ rows: [{ name: '비밀약정 5mg', dose: '1정', freq: '2', days: '28', usage: '식후', unclear: false }], more: false }) } }], usage: { prompt_tokens: 10, completion_tokens: 5 } };
const go = async (u, b = { image: img }, e = {}, f = reply(good)) => handle(u ? U(u) : null, b, { ...env, ...e }, store, f), none = async (n, p, t) => { const c = calls, r = await p; ok(n, t(r) && calls === c, r.body); };
await none('로그인 없음', go(0), r => r.status === 401); await none('구성원 아님', go(99), r => r.status === 403); await none('도우미', go(3), r => r.status === 403); await none('기간 끝남', go(4), r => r.status === 403);
await none('허용 안 한 방', go(5), r => r.body.why === 'off'); await none('방 목록이 비면 꺼짐', go(1, undefined, { rooms: [] }), r => r.body.why === 'off'); await none('모든 방(*): 다른 방도 켜지지만 동의는 필요', go(5, undefined, { rooms: ['*'] }), r => r.body.why === 'consent'); await none('꺼 둠', go(1, undefined, { on: false }), r => r.body.why === 'off'); await none('회사 안 정함', go(1, undefined, { provider: '' }), r => r.body.why === 'off');
await none('동의 없음', go(2), r => r.body.why === 'consent'); await none('옛 문구 동의', go(1, undefined, { version: 'v2' }), r => r.body.why === 'consent');
await none('그림 아님', go(1, { image: Buffer.from('hello').toString('base64') }), r => r.body.why === 'image'); await none('너무 큼', go(1, { image: 'A'.repeat(1500000) }), r => r.body.why === 'image'); await none('그림 없음', go(1, {}), r => r.body.why === 'image');
ok('막힌 것은 횟수에 안 셈', (await q('select count(*)::int n from ai_usage'))[0].n === 0); const st = await go(1, { action: 'status' }); ok('상태 묻기', st.body.agreed === true && calls === 0);
const r1 = await go(1); ok('정상 읽기', r1.body.ok && r1.body.rows[0].name === '비밀약정 5mg' && r1.body.rows[0].dose === '1' && r1.body.left === 2, r1.body); ok('저장 안 하기', sent.store === false && sent.providerOptions.openai.store === false); ok('학습 금지·회사 하나', sent.providerOptions.gateway.disallowPromptTraining === true && sent.providerOptions.gateway.only.join() === 'openai');
await db.query(INS, [ra, A, 'v1', false]); await none('껐으면 막힘', go(1), r => r.body.why === 'consent'); await db.query(INS, [ra, A, 'v1', true]);
ok('크레딧 없음', (await go(1, undefined, {}, reply({}, 402))).body.why === 'busy'); ok('잘린 답 버림', (await go(1, undefined, {}, reply({ choices: [{ finish_reason: 'length', message: { content: '{"rows":[]}' } }] }))).body.why === 'shape');
await none('하루 횟수 넘음', go(1), r => r.body.why === 'day'); ok('시간 초과', (await go(1, undefined, { dayMax: 9 }, async () => { throw new DOMException('t', 'TimeoutError'); })).body.why === 'slow'); await go(1, undefined, { dayMax: 9 }); await none('한 달 횟수 넘음', go(1, undefined, { dayMax: 9 }), r => r.body.why === 'month');
const us = await q('select ok,in_tokens,ms from ai_usage order by created_at'); ok('횟수 5줄, 결과 기록', us.length === 5 && us.filter(x => x.ok).length === 2 && us.every(x => x.ok !== null), us);
ok('기록에 약 이름·키 없음', logs.length > 3 && !/비밀약|K-SECRET/.test(logs.join())); ok('사진·글 칸 없음', !(await q(`select column_name c from information_schema.columns where table_name in ('ai_usage','ai_consents')`)).some(x => /image|text|name|body/.test(x.c)));
ok('이상한 답', cleanRows('x') === null && cleanRows('{}') === null); const c = cleanRows(JSON.stringify({ rows: Array(25).fill({ name: '가<b>나정 5mg', dose: '0.5', freq: '세번', days: '900101-1234567', usage: null, unclear: false }), more: false })); ok('답 다듬기', c.rows.length === 20 && c.more && c.rows[0].dose === '0.5' && c.rows[0].freq === null && c.rows[0].days === null && !/[<>]/.test(c.rows[0].name), c.rows[0]);
ok('시험 그림 30장 모두 받아짐', fs.readdirSync(path.join(R, 'docs/rx-ai-test/out')).filter(f => /^\d\d\.jpg$/.test(f)).every(f => badImage(fs.readFileSync(path.join(R, 'docs/rx-ai-test/out', f)).toString('base64')) === null));
await db.exec(`update ai_usage set created_at=now()-interval '91 days' where ok; update ocr_stats set created_at=now()-interval '91 days'`); const cl = (await q('select cleanup_old() j'))[0].j; ok('90일 정리', cl.ai_usage === 2 && (await q('select 1 from ocr_stats')).length === 1, cl);
console.log(`서버 초안 시험 ${pass}개 통과, ${fail}개 실패`); process.exitCode = fail ? 1 : 0;
if (process.argv[3]) console.log([...why].join('\n'));
