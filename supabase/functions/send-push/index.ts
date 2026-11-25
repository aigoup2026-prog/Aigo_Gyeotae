// send-push — 가족방 구성원에게 웹 푸시 보내기 (design.md §4)
// 호출자: DB 트리거(pg_net)만. x-push-secret 헤더가 Vault의 push_hook_secret 과 같아야 한다.
//        (verify_jwt 를 끄고 배포하므로 이 검사가 유일한 문이다)
// 입력: { event, room_id, record, old? }   event: sos.insert | sos.ack | moods.insert | tasks.asked | tasks.taken | members.insert | slots.done | tasks.alarm(cron, record.day 로 하루 1회) | daily.expiry(cron, record.step d1|h1) | minds.insert(한 마디 공유) | minds.photo(마음 날씨 사진, 0038 — record.day 는 "날짜:파일이름"이라 사진마다 한 번) | cheers.insert | rest.step(record.step·actor, 단계마다 1회) | nonews.first / nonews.second(cron, record.day 로 하루 1회)
// 동작: 받는 사람 고르기 → 문구 만들기 → push_subscriptions 마다 전송 → notification_log(dedupe_key) → 죽은 구독 dead_at
// 상태: 2026-11-03 작성. 실제 수신은 실기기에서만 확인 가능
import webpush from "npm:web-push@3.6.7";
import { admin, cors, json } from "../_shared/supabase.ts";

type Member = { id: string; name: string; role: string; sos_first?: boolean; app_less?: boolean; created_at?: string; expires_at?: string | null };
// 역할 5개(2026-11-05): primary 주 간병인 · admin 주 관리자 · family 가족 · helper 간병인 · daily 일일 도우미(기간 만료 뒤엔 받지 않는다)
const alive = (m: Member) => !m.expires_at || new Date(m.expires_at) > new Date();

webpush.setVapidDetails(
  Deno.env.get("VAPID_SUBJECT") ?? "mailto:admin@example.com",
  Deno.env.get("VAPID_PUBLIC_KEY") ?? "",
  Deno.env.get("VAPID_PRIVATE_KEY") ?? "",
);

/* 누가 받는가 (brd 즉시 알림 표) */
function recipients(event: string, members: Member[], record: Record<string, unknown>): Member[] {
  const others = members.filter((m) => m.role !== "primary" && alive(m));
  const primary = members.filter((m) => m.role === "primary");
  switch (event) {
    case "sos.insert":
    case "moods.insert":
    case "tasks.asked":
      return others;
    case "sos.ack":
    case "tasks.taken":
    case "members.insert":
    case "slots.done":
    case "tasks.alarm":
    case "cheers.insert":
      return primary;
    case "rest.step":   // 주 간병인 + 주 관리자 + 가족, 단계를 마친 본인은 빼고
      return members.filter((m) => ["primary", "admin", "family"].includes(m.role) && alive(m) && m.id !== record.actor);
    case "nonews.first": {  // 무소식 1단계: '먼저 전화' 가족 → 없으면 주 관리자 → 없으면 앱 쓰는 가족 중 먼저 들어온 사람
      const withApp = others.filter((m) => !m.app_less).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
      const fam = withApp.filter((m) => m.role === "admin" || m.role === "family");   // 간병인·일일 도우미는 1단계 대상이 아니다 (2단계에서 모두에게)
      const first = fam.find((m) => m.sos_first) ?? fam.find((m) => m.role === "admin") ?? fam[0];
      return first ? [first] : [];
    }
    case "nonews.second":   // 무소식 2단계(22:00): 가족 모두
      return others;
    case "nonews.me1":      // 무소식 주 간병인 알림 — 가족보다 30분 먼저(17:30·21:30), 마음 날씨 권하기 (2026-11-16, ADR-017)
    case "nonews.me2":
      return primary;
    case "minds.insert":    // 마음 날씨 한 마디를 가족과 나눔(share=true) → 주 간병인 빼고 전원 (R2, 2026-11-14)
      return others;
    case "minds.photo":     // 마음 날씨 사진(2026-11-25, 0038·photo-design.md) → minds.insert 와 같은 사람(주 간병인 빼고 전원)
      return others;
    case "mind.tell":       // v3 '가족에게 요즘 마음 말하기'(주 간병인, 하루 한 번) → 가족 전원 (2026-11-14)
      return others;
    case "daily.expiry":    // 일일 도우미 기간 알림(cron, 2026-11-10): 본인 + 주 간병인·주 관리자
      return members.filter((m) => alive(m) && (m.id === record.id || m.role === "primary" || m.role === "admin"));
    default:
      return [];
  }
}

/* 호칭 — 앱 화면(index.html render 치환)과 같은 규칙:
   남편을 돌보면 주 간병인은 '엄마', 아내를 돌보면 '아빠', 부모님·그 밖의 가족을 돌보면 '이름 님' */
type Room = { patient_rel: string | null; patient_name: string | null };
function carerTitle(room: Room, primaryName: string) {
  if (room.patient_rel === "남편") return "엄마";
  if (room.patient_rel === "아내") return "아빠";
  return `${primaryName} 님`;
}
/* 받침 있으면 '이/을/은', 없으면 '가/를/는'. '님'으로 끝나면 받침 있음 */
const hasBatchim = (s: string) => { const c = s.charCodeAt(s.length - 1); return c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 !== 0 : false; };
const josa = (s: string, a: string, b: string) => s + (hasBatchim(s) ? a : b);

/* 무슨 문구인가. 본문에 가족이 적은 할 일 이름·안부 글 앞부분이 들어간다 (2026-11-09 사용자 결정 '지금처럼 유지', privacy.html 6절에 명시) */
function message(event: string, members: Member[], record: Record<string, unknown>, room: Room) {
  const primaryName = members.find((m) => m.role === "primary")?.name ?? "가족";
  const carer = carerTitle(room, primaryName);                      // 가족·도우미가 받는 알림에서 주 간병인을 부르는 말
  const by = (id: unknown) => members.find((m) => m.id === id)?.name ?? "가족"; // 주 간병인이 받는 알림에서 가족 이름
  /* 2026-11-22 사용자 결정(B): 사람 이름 뒤에 ' 님'을 붙이고 말끝은 높임말. 이름을 모르면 '가족' 그대로. '엄마'·'아빠' 호칭은 그대로 */
  const nim = (n: string) => (n === "가족" ? n : `${n} 님`);
  const byN = (id: unknown) => nim(by(id));
  switch (event) {
    case "sos.insert":
      return { title: "도와주세요", body: `${josa(carer, "이", "가")} 도움을 요청하셨어요. 지금 바로 전화해 주세요.`, url: "/", tag: `sos:${record.id}` };
    case "sos.ack":
      return { title: "확인하셨어요", body: `${josa(byN(record.acked_by), "이", "가")} 확인하셨어요. 곧 전화가 올 거예요.`, url: "/", tag: `sos:${record.id}` };
    case "moods.insert":
      return { title: `${carer} 오늘 기분`, body: record.kind === "hard" ? "“조금 힘들어요”를 보내셨어요. 안부 한마디 전해 보세요." : "“괜찮아요”를 보내셨어요.", url: "/", tag: `mood:${record.id}` };
    case "tasks.asked":
      return { title: `${carer} 부탁`, body: `“${record.label}” 맡아 줄 수 있을까요?`, url: "/", tag: `task:${record.id}` };
    case "tasks.taken":
      return { title: "맡으셨어요", body: `${josa(byN(record.ask_by), "이", "가")} “${record.label}”${hasBatchim(String(record.label)) ? "을" : "를"} 맡으셨어요.`, url: "/", tag: `task:${record.id}` };
    case "members.insert":
      return { title: "가족이 들어오셨어요", body: `${josa(nim(String(record.name)), "이", "가")} 가족방에 들어오셨어요.`, url: "/", tag: `member:${record.id}` };
    case "tasks.alarm":  // 약·할 일 알림(cron). 문구는 앱 안 알림 창과 같은 말투
      return { title: /약/.test(String(record.label)) ? "약 드실 시간이에요" : "할 일 시간이에요", body: `“${record.label}” · ${record.alarm_at}`, url: "/", tag: `alarm:${record.id}` };
    case "cheers.insert": {  // 안부: 가족 이름 + 글 앞부분 (길면 자른다)
      const t = String(record.body ?? "").trim(); const short = t.length > 60 ? t.slice(0, 60) + "…" : t;
      const vs = Number(record.voice_sec || 0), vlen = vs ? `${Math.floor(vs / 60)}:${String(vs % 60).padStart(2, "0")}` : "";   // 목소리 안부(0034, ADR-020)
      const body = vs ? (short ? `목소리 안부 (${vlen}) · “${short}”` : `목소리 안부를 보내셨어요 (${vlen})`) : `“${short}”`;
      return { title: `${byN(record.from_member)} 안부`, body, url: "/", tag: `cheer:${record.id}` };
    }
    case "rest.step": {  // 쉼 신청 4단계. 문구는 앱 화면(STEPS·KIND_SHORT)과 같은 말
      const STEPS = ["기관 찾기", "기관에 전화해 날짜 확인", "이용 계약", "쉬는 날 확정"];
      const kind = record.kind === "home" ? "집으로 요양보호사" : "시설에서 하룻밤";
      const [, mm, dd] = String(record.date ?? "").split("-").map(Number);
      const when = mm ? `${mm}/${dd}` : "";
      const step = Number(record.step ?? 0);
      const done = Array.isArray(record.steps_done) ? record.steps_done.filter(Boolean).length : step + 1;
      if (step >= 3) return { title: "쉬는 날이 잡혔어요", body: `${when} ${kind}. 그날 돌봄은 기관이 맡아요.`, url: "/", tag: `rest:${record.id}` };
      return { title: `쉬는 날 신청 ${done}/4`, body: `${josa(byN(record.actor), "이", "가")} ‘${STEPS[step]}’ 단계를 마치셨어요. (${when} ${kind})`, url: "/", tag: `rest:${record.id}` };
    }
    case "nonews.first":   // 문구는 프로토타입 가족 화면 안내와 같은 말
      return { title: `오늘 아직 ${carer} 소식이 없어요`, body: "먼저 안부 전화를 드려 보세요. 밤 10시까지 소식이 없으면 다른 가족에게도 알려요.", url: "/", tag: `nonews:${record.day}` };
    case "nonews.second":
      return { title: `오늘 아직 ${carer} 소식이 없어요`, body: "밤 10시가 지났어요. 가족이 돌아가며 안부 전화를 드려 주세요.", url: "/", tag: `nonews:${record.day}` };
    case "nonews.me1":     // 주 간병인 문구 (사용자 문구, 띄어쓰기만 앱 말투)
      return { title: "오늘 마음 날씨", body: "오늘 마음 날씨를 남겨 주실래요?", url: "/", tag: `nonews-me:${record.day}` };
    case "nonews.me2":
      return { title: "오늘 마음 날씨", body: "아직 마음 날씨를 안 남겨 주셨어요. 간병인 분의 마음을 알고 싶어요.", url: "/", tag: `nonews-me:${record.day}` };
    case "slots.done":
      return { title: "다녀오셨어요", body: `${josa(byN(record.assignee), "이", "가")} “${record.label}” 다녀오셨어요.`, url: "/", tag: `slot:${record.id}` };
    case "minds.insert": {  // 마음 날씨: 제목에 날씨 말, 본문에 한 마디 앞부분 (문구는 앱 쉼 화면 SKY_WORD 와 같다)
      const v = Number(record.v ?? 0.5); const word = ["비가 와요", "많이 흐려요", "조금 흐려요", "맑아요", "활짝 맑아요"][Math.min(4, Math.floor(v * 5))];
      const t = String(record.note ?? ""); const short = t.length > 60 ? t.slice(0, 60) + "…" : t;
      const vs = Number(record.voice_sec || 0);   // 목소리 한 마디(0034, ADR-020)
      return { title: `${carer} 오늘 마음 날씨 · ${word}`, body: short ? `“${short}”` : vs ? `목소리로 한 마디를 남기셨어요 (${Math.floor(vs / 60)}:${String(vs % 60).padStart(2, "0")})` : "오늘 마음 날씨를 남기셨어요.", url: "/", tag: `mind:${record.day}` };
    }
    case "minds.photo": {   // 마음 날씨 사진: 제목에 '사진 1장', 본문은 한 마디(없으면 안내). 큰 사진은 아래 본체에서 서명 주소로 붙임
      const v = Number(record.v ?? 0.5); const word = ["비가 와요", "많이 흐려요", "조금 흐려요", "맑아요", "활짝 맑아요"][Math.min(4, Math.floor(v * 5))];
      const t = String(record.note ?? ""); const short = t.length > 60 ? t.slice(0, 60) + "…" : t;
      return { title: `${carer} 오늘 마음 날씨 · ${word} · 사진 1장`, body: short ? `“${short}”` : "사진을 보내셨어요. 눌러서 보세요.", url: "/", tag: `mind:${String(record.day ?? "").slice(0, 10)}` };
    }
    case "mind.tell":
      return { title: `${carer} 소식`, body: "요즘 마음이 힘들다고 하셨어요. 안부 전화나 한 마디를 남겨 주세요.", url: "/", tag: `mindtell:${record.day}` };
    case "daily.expiry": {  // 일일 도우미 기간: 하루 전(전날 18:00)·1시간 전. 본인과 관리자가 같은 문구를 받는다
      const soon = record.step === "h1" ? "1시간 뒤에 끝나요" : "내일 끝나요";
      return { title: `함께하는 기간이 ${soon}`, body: `${record.name} 님은 ${record.until}까지 함께해요. 계속 함께하려면 주 간병인·주 관리자가 새 초대를 보내 주세요.`, url: "/", tag: `daily:${record.id}:${record.step}` };
    }
    default:
      return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const secret = Deno.env.get("PUSH_HOOK_SECRET");
  if (!secret || req.headers.get("x-push-secret") !== secret) return json({ error: "forbidden" }, 403);

  const body = await req.json().catch(() => ({}));
  const { event, room_id, record } = body;
  if (!event || !room_id || !record) return json({ error: "event, room_id, record 필요" }, 400);

  const db = admin();
  const [{ data: members }, { data: room }] = await Promise.all([
    db.from("members").select("id, name, role, sos_first, app_less, created_at, expires_at").eq("room_id", room_id),
    db.from("rooms").select("patient_rel, patient_name").eq("id", room_id).maybeSingle(),
  ]);
  if (!members?.length) return json({ sent: 0, reason: "no members" });

  const to = recipients(event, members, record);
  const msg = message(event, members, record, room ?? { patient_rel: null, patient_name: null });
  if (!to.length || !msg) return json({ sent: 0, reason: "no recipients" });
  // 문구 확인용: 보내지 않고 받는 사람·문구만 돌려준다 (테스트·문서용)
  // 마음 날씨 사진: 안드로이드 알림에 큰 사진(아이폰은 무시). 서명 주소 7일, 실패해도 글 알림은 보낸다
  if (event === "minds.photo" && typeof record.photo_path === "string" && record.photo_path) {
    try {
      const { data: su } = await db.storage.from("photos").createSignedUrl(record.photo_path, 7 * 86400);
      if (su?.signedUrl) (msg as Record<string, unknown>).image = su.signedUrl;
    } catch (_) { /* 글 알림만 */ }
  }
  if (body.preview) return json({ to: to.map((m) => m.name), msg });

  const { data: subs } = await db.from("push_subscriptions").select("id, member_id, endpoint, p256dh, auth")
    .eq("room_id", room_id).in("member_id", to.map((m) => m.id)).is("dead_at", null);

  const results: Record<string, string> = {};
  for (const m of to) {
    const mine = (subs ?? []).filter((s) => s.member_id === m.id);
    const suffix = record.day ?? record.step;  // 반복 알림(cron)은 날짜, 쉼은 단계 번호까지 넣어 같은 사건을 한 번만
    const dedupe_key = `${event}:${record.id}${suffix !== undefined && suffix !== null ? ":" + suffix : ""}:${m.id}`;
    // 같은 사건을 같은 사람에게 두 번 보내지 않는다 (unique → 두 번째 insert는 실패)
    const { error: dup } = await db.from("notification_log").insert({ room_id, to_member: m.id, kind: event, result: mine.length ? "sending" : "no_subscription", dedupe_key });
    if (dup) { results[m.name] = "duplicate"; continue; }
    if (!mine.length) { results[m.name] = "no_subscription"; continue; }
    let result = "sent";
    for (const s of mine) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(msg), { TTL: 600, urgency: event.startsWith("sos") ? "high" : "normal" });
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode ?? 0;
        result = `failed:${code}`;
        if (code === 404 || code === 410) await db.from("push_subscriptions").update({ dead_at: new Date().toISOString() }).eq("id", s.id);
      }
    }
    await db.from("notification_log").update({ result }).eq("dedupe_key", dedupe_key);
    results[m.name] = result;
  }
  return json({ sent: Object.values(results).filter((r) => r === "sent").length, results });
});
