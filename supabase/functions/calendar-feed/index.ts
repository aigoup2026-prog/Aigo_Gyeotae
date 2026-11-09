// calendar-feed — 캘린더 연동(밀어내기): 가족방 구독 주소(iCal) (calendar-feed-design.md, 결정 2026-11-06)
// POST { action: 'status' | 'issue' | 'revoke' }  — 구성원(주 간병인·주 관리자·가족)만. 간병인·일일 도우미 불가 (결정 3)
// GET  /calendar-feed/<code>.ics                   — 코드를 아는 누구나(로그인 없음). verify_jwt 를 끄고 배포한다
// 내보내는 것: 날짜 있는 할 일 / 이번 주 당번 / 확정된 쉬는 날(결정 2). 제목에 할 일 이름, 설명에 시간·맡은 사람·쉬는 날 종류(결정 5 변경, 2026-11-06 사용자) —
//              가족이 쓴 글이 그대로 나가므로 안내 문구·개인정보처리방침에 적는다. 반복 할 일·본인 약은 제외. 지난 일정은 PAST_DAYS 일(결정 8: 60일).
// 가족방당 유효한 주소 하나(결정 7). 캘린더 이름 "곁에 캘린더"(결정 4).
import { admin, callerUid, cors, json } from "../_shared/supabase.ts";

const PAST_DAYS = 60;
const CAL_NAME = "곁에 캘린더";
const ISSUERS = ["primary", "admin", "family"];
const alive = (m: { expires_at?: string | null }) => !m.expires_at || new Date(m.expires_at) > new Date();

function code24() {
  const abc = "abcdefghijklmnopqrstuvwxyz0123456789"; const buf = new Uint8Array(24); crypto.getRandomValues(buf);
  return Array.from(buf, (b) => abc[b % abc.length]).join("");
}
const kstDate = (iso: string) => new Date(new Date(iso).getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10); // KST 날짜
const ymd = (d: string) => d.replace(/-/g, "");
const addDays = (d: string, n: number) => { const x = new Date(d + "T00:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
/* RFC 5545 3.1: 한 줄은 75옥텟을 넘기지 않는다 → 넘으면 CRLF + 공백으로 접는다 (한글은 글자당 3바이트) */
function fold(line: string) {
  const enc = new TextEncoder(); const out: string[] = []; let cur = "";
  for (const ch of line) { if (enc.encode(cur + ch).length > 75) { out.push(cur); cur = " " + ch; } else cur += ch; }
  out.push(cur); return out.join("\r\n");
}

function feedUrls(code: string) {
  const base = Deno.env.get("SUPABASE_URL") ?? "";
  const url = `${base}/functions/v1/calendar-feed/${code}.ics`;
  return { url, webcal: url.replace(/^https?:\/\//, "webcal://") };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const db = admin();

  /* ── GET /<code>.ics : 캘린더 앱이 읽는다 ── */
  if (req.method === "GET") {
    const m = new URL(req.url).pathname.match(/\/calendar-feed\/([a-z0-9]{24})\.ics$/);
    if (!m) return new Response("", { status: 404, headers: cors });
    const { data: feed } = await db.from("calendar_feeds").select("id, room_id, fetch_count").eq("code", m[1]).is("revoked_at", null).maybeSingle();
    if (!feed) return new Response("", { status: 404, headers: cors });

    const today = kstDate(new Date().toISOString()); const since = addDays(today, -PAST_DAYS);
    const [{ data: tasks }, { data: slots }, { data: rests }, { data: members }] = await Promise.all([
      db.from("tasks").select("id, date, created_at, label, time_desc, ask_status, ask_by").eq("room_id", feed.room_id).not("date", "is", null).gte("date", since),
      db.from("slots").select("id, dow, created_at, label, part, assignee, done_day").eq("room_id", feed.room_id).gte("created_at", new Date(Date.now() - (PAST_DAYS + 7) * 864e5).toISOString()),
      db.from("rest_requests").select("id, date, steps_done, created_at, kind").eq("room_id", feed.room_id).gte("date", since),
      db.from("members").select("id, name").eq("room_id", feed.room_id),
    ]);
    const nameOf = (id: unknown) => members?.find((m) => m.id === id)?.name ?? null;
    const now = stamp(new Date().toISOString());
    const ev = (uid: string, date: string, title: string, created: string, desc: string[]) => [
      "BEGIN:VEVENT", `UID:${uid}@gyeotae`, `DTSTAMP:${now}`, `DTSTART;VALUE=DATE:${ymd(date)}`, `DTEND;VALUE=DATE:${ymd(addDays(date, 1))}`,
      `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(desc.filter(Boolean).concat("곁에 앱에서 보기").join("\n"))}`, `CREATED:${stamp(created)}`, "TRANSP:TRANSPARENT", "END:VEVENT",
    ];
    const lines: string[] = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//곁에//calendar-feed//KO", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
      `X-WR-CALNAME:${CAL_NAME}`, "X-WR-TIMEZONE:Asia/Seoul", "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H",
    ];
    for (const t of tasks ?? []) {
      const who = t.ask_status === "taken" ? nameOf(t.ask_by) : t.ask_status === "asked" ? "맡을 가족 찾는 중" : null;
      lines.push(...ev(`task-${t.id}`, t.date, `[곁에] ${t.label}`, t.created_at, [t.time_desc ? `시간: ${t.time_desc}` : "", who ? `맡은 사람: ${who}` : ""]));
    }
    for (const s of slots ?? []) {   // 당번 날짜 = 만든 날(KST)부터 가장 가까운 그 요일 (dow 0=월 … 6=일, js/db.js 와 같은 규칙)
      const made = kstDate(s.created_at); const madeDow = (new Date(made + "T00:00:00Z").getUTCDay() + 6) % 7; // 0=월
      const date = addDays(made, (s.dow - madeDow + 7) % 7);
      const who = s.assignee ? nameOf(s.assignee) : null;
      if (date >= since) lines.push(...ev(`slot-${s.id}`, date, `[곁에] 당번 · ${s.label}`, s.created_at, [`시간대: ${s.part}`, who ? `맡은 사람: ${who}${s.done_day ? " (다녀왔어요)" : ""}` : "맡을 사람 찾는 중"]));
    }
    for (const r of rests ?? []) {
      const done = Array.isArray(r.steps_done) && r.steps_done.length === 4 && r.steps_done.every((x: unknown) => x);
      const kind = r.kind === "home" ? "집으로 요양보호사" : "시설에서 하룻밤";
      if (done) lines.push(...ev(`rest-${r.id}`, r.date, `[곁에] 쉬는 날 · ${kind}`, r.created_at, [`${kind} · 그날 돌봄은 기관이 맡아요`]));
    }
    lines.push("END:VCALENDAR");
    await db.from("calendar_feeds").update({ last_fetched_at: new Date().toISOString(), fetch_count: (feed.fetch_count ?? 0) + 1 }).eq("id", feed.id);
    return new Response(lines.map(fold).join("\r\n") + "\r\n", {
      headers: { ...cors, "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "private, max-age=900", "Content-Disposition": "inline; filename=gyeotae.ics" },
    });
  }

  /* ── POST status / issue / revoke : 앱이 부른다 ── */
  const uid = await callerUid(req);
  if (!uid) return json({ error: "로그인이 필요해요" }, 401);
  const body = await req.json().catch(() => ({}));
  // 한 계정에 구성원 행이 둘이어도(드묾) 오류 대신 최근 행을 쓴다
  const { data: me } = await db.from("members").select("id, room_id, role, expires_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!me || !alive(me)) return json({ error: "가족방 구성원이 아니에요" }, 403);
  const current = async () => (await db.from("calendar_feeds").select("code, created_at, last_fetched_at, fetch_count").eq("room_id", me.room_id).is("revoked_at", null).maybeSingle()).data;

  if (body.action === "status") {
    const f = await current();
    return json(f ? { ...feedUrls(f.code), created_at: f.created_at, last_fetched_at: f.last_fetched_at, fetch_count: f.fetch_count } : { url: null });
  }
  if (!ISSUERS.includes(me.role)) return json({ error: "캘린더 주소는 주 간병인·주 관리자·가족만 만들 수 있어요" }, 403);

  if (body.action === "issue") {   // 있으면 철회하고 새로 (다시 만들기)
    await db.from("calendar_feeds").update({ revoked_at: new Date().toISOString() }).eq("room_id", me.room_id).is("revoked_at", null);
    for (let i = 0; i < 5; i++) {
      const code = code24();
      const { data, error } = await db.from("calendar_feeds").insert({ room_id: me.room_id, code, created_by: me.id }).select("created_at").single();
      if (!error) return json({ ...feedUrls(code), created_at: data.created_at, last_fetched_at: null, fetch_count: 0 });
      if (!/duplicate/i.test(error.message)) return json({ error: error.message }, 500);
    }
    return json({ error: "주소를 만들지 못했어요. 다시 시도해 주세요" }, 500);
  }
  if (body.action === "revoke") {
    await db.from("calendar_feeds").update({ revoked_at: new Date().toISOString() }).eq("room_id", me.room_id).is("revoked_at", null);
    return json({ url: null });
  }
  return json({ error: "action은 status · issue · revoke" }, 400);
});
