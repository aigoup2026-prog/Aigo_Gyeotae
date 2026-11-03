// send-push — 가족방 구성원에게 웹 푸시 보내기 (design.md §4)
// 호출자: DB 트리거(pg_net)만. x-push-secret 헤더가 Vault의 push_hook_secret 과 같아야 한다.
//        (verify_jwt 를 끄고 배포하므로 이 검사가 유일한 문이다)
// 입력: { event, room_id, record, old? }   event: sos.insert | sos.ack | moods.insert | tasks.asked | tasks.taken | members.insert
// 동작: 받는 사람 고르기 → 문구 만들기 → push_subscriptions 마다 전송 → notification_log(dedupe_key) → 죽은 구독 dead_at
// 상태: 2026-11-03 작성. 실제 수신은 실기기에서만 확인 가능
import webpush from "npm:web-push@3.6.7";
import { admin, cors, json } from "../_shared/supabase.ts";

type Member = { id: string; name: string; role: string };

webpush.setVapidDetails(
  Deno.env.get("VAPID_SUBJECT") ?? "mailto:admin@example.com",
  Deno.env.get("VAPID_PUBLIC_KEY") ?? "",
  Deno.env.get("VAPID_PRIVATE_KEY") ?? "",
);

/* 누가 받는가 (brd 즉시 알림 표) */
function recipients(event: string, members: Member[], record: Record<string, unknown>): Member[] {
  const others = members.filter((m) => m.role !== "primary");
  const primary = members.filter((m) => m.role === "primary");
  switch (event) {
    case "sos.insert":
    case "moods.insert":
    case "tasks.asked":
      return others;
    case "sos.ack":
    case "tasks.taken":
    case "members.insert":
      return primary;
    default:
      return [];
  }
}

/* 무슨 문구인가. 알림 본문에는 건강정보를 담지 않는다 (동의서 제3자 제공 문구와 맞춤) */
function message(event: string, members: Member[], record: Record<string, unknown>) {
  const primary = members.find((m) => m.role === "primary")?.name ?? "가족";
  const by = (id: unknown) => members.find((m) => m.id === id)?.name ?? "가족";
  switch (event) {
    case "sos.insert":
      return { title: "도와주세요", body: `${primary} 님이 도움을 요청했어요. 지금 바로 전화해 주세요.`, url: "/", tag: `sos:${record.id}` };
    case "sos.ack":
      return { title: "확인했어요", body: `${by(record.acked_by)} 님이 확인했어요. 곧 전화가 올 거예요.`, url: "/", tag: `sos:${record.id}` };
    case "moods.insert":
      return { title: `${primary} 님 오늘 기분`, body: record.kind === "hard" ? "“조금 힘들어요”를 보냈어요. 안부 한마디 전해 보세요." : "“괜찮아요”를 보냈어요.", url: "/", tag: `mood:${record.id}` };
    case "tasks.asked":
      return { title: "부탁이 왔어요", body: `${primary} 님: “${record.label}” 맡아 줄 수 있을까요?`, url: "/", tag: `task:${record.id}` };
    case "tasks.taken":
      return { title: "맡았어요", body: `${by(record.ask_by)} 님이 “${record.label}”을(를) 맡았어요.`, url: "/", tag: `task:${record.id}` };
    case "members.insert":
      return { title: "가족이 들어왔어요", body: `${record.name} 님이 가족방에 들어왔어요.`, url: "/", tag: `member:${record.id}` };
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
  const { data: members } = await db.from("members").select("id, name, role").eq("room_id", room_id);
  if (!members?.length) return json({ sent: 0, reason: "no members" });

  const to = recipients(event, members, record);
  const msg = message(event, members, record);
  if (!to.length || !msg) return json({ sent: 0, reason: "no recipients" });

  const { data: subs } = await db.from("push_subscriptions").select("id, member_id, endpoint, p256dh, auth")
    .eq("room_id", room_id).in("member_id", to.map((m) => m.id)).is("dead_at", null);

  const results: Record<string, string> = {};
  for (const m of to) {
    const mine = (subs ?? []).filter((s) => s.member_id === m.id);
    const dedupe_key = `${event}:${record.id}:${m.id}`;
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
