// invite-accept — 초대 코드로 가족방 들어가기 (design.md §4)
// 입력: { code, name, rel, phone, consent: true, move?: true }
// 동작: invites 확인(미사용·미만료)
//       → 이 폰이 다른 가족방 구성원이면: move 없으면 { ask_move, current } 로 되묻고, move 면 예전 방에서 이 폰을 뺀다(ADR-008 규칙, 그 행의 푸시 구독 행도 삭제)
//       → 같은 이름이면 '이름(관계)'·'이름(2)'로 구분 → members insert(service_role) → used_at
//       → 주 간병인에게 '새 구성원' 푸시는 DB 트리거(pg_net)가 처리 (Phase 1-5)
// 출력: { room_id, member_id, role, name, renamed, moved, expires_at }
// 상태: 2026-11-10 폰 하나에 가족방 하나(옮기기) 추가
import { admin, callerUid, cors, json } from "../_shared/supabase.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const uid = await callerUid(req);
  if (!uid) return json({ error: "로그인이 필요해요" }, 401);

  const body = await req.json().catch(() => ({}));
  const code = String(body.code ?? "").trim();
  if (!/^\d{6}$/.test(code)) return json({ error: "초대 코드는 숫자 6자리예요" }, 400);
  if (!body.name || !body.consent) return json({ error: "이름과 동의가 필요해요" }, 400);

  const db = admin();
  const { data: inv } = await db.from("invites").select("*").eq("code", code).maybeSingle();
  if (!inv) { console.log(JSON.stringify({ at: "invite-accept", code, result: "no_such_code" })); return json({ error: "없는 초대 코드예요. 숫자 6자리를 다시 확인해 주세요" }, 404); }
  if (inv.used_at) return json({ error: "이미 쓴 초대 링크예요. 새 링크를 받아 주세요" }, 409);
  if (new Date(inv.expires_at) < new Date()) return json({ error: "기한이 지난 초대 링크예요" }, 410);

  // 이미 그 방 구성원이면 코드만 소비하고 그대로 반환
  const { data: existing } = await db.from("members").select("id, role, name").eq("room_id", inv.room_id).eq("user_id", uid).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (existing) {
    await db.from("invites").update({ used_at: new Date().toISOString() }).eq("id", inv.id);
    return json({ room_id: inv.room_id, member_id: existing.id, role: existing.role, name: existing.name, renamed: false });
  }

  // 폰 하나에 가족방 하나(2026-11-10): 이 폰이 다른 가족방의 구성원이면 옮길지 먼저 묻는다(ask_move). body.move 가 true 면 옮긴다.
  //   빼는 규칙은 '처음부터 다시 시작'(ADR-008)과 같다 — 주 간병인이던 행은 user_id 만 비워 재연결로 돌아갈 수 있게, 나머지는 행을 지운다(기록이 참조해 못 지우면 user_id 만 비움)
  let moved = false;
  const { data: elsewhere } = await db.from("members").select("id, room_id, role, expires_at").eq("user_id", uid).neq("room_id", inv.room_id);
  if (elsewhere?.length) {
    const now = new Date();
    const live = elsewhere.filter((e) => !e.expires_at || new Date(e.expires_at) > now);
    if (live.length && !body.move) {
      const { data: r } = await db.from("rooms").select("patient_name").eq("id", live[0].room_id).maybeSingle();
      console.log(JSON.stringify({ at: "invite-accept", code, result: "ask_move", from: live[0].room_id }));
      return json({ ask_move: true, current: { patient_name: r?.patient_name ?? "", role: live[0].role } });
    }
    for (const e of elsewhere) {
      // 이 기기의 옛 방 구독 행. 남기면 새 방에서 구독을 다시 저장할 때 endpoint가 겹쳐 RLS에 막힌다(가족 행은 cascade로 지워지지만 주 간병인 행은 남으므로 여기서 지운다)
      await db.from("push_subscriptions").delete().eq("member_id", e.id);
      if (e.role === "primary") { await db.from("members").update({ user_id: null }).eq("id", e.id); continue; }
      const { error: dErr } = await db.from("members").delete().eq("id", e.id);
      if (dErr) await db.from("members").update({ user_id: null }).eq("id", e.id);
    }
    moved = live.length > 0;
    console.log(JSON.stringify({ at: "invite-accept", code, result: "moved", from: elsewhere.map((e) => e.room_id) }));
  }

  // 같은 가족방 안에서 이름은 하나뿐이어야 한다(화면이 이름으로 사람을 찾는다). 2026-11-09
  // 2026-11-10: 겹치면 거부하지 않고 구분을 붙여 들여보낸다 — 관계가 다르면 '이름(관계)', 그래도 겹치면 '이름(2)', '이름(3)'…
  const base = String(body.name).trim();
  const { data: others } = await db.from("members").select("name").eq("room_id", inv.room_id);
  const taken = new Set((others ?? []).map((m) => String(m.name).trim().toLowerCase()));
  let name = base, renamed = false;
  if (taken.has(base.toLowerCase())) {
    renamed = true;
    const withRel = body.rel ? `${base}(${String(body.rel).trim()})` : "";
    if (withRel && !taken.has(withRel.toLowerCase())) name = withRel;
    else { let n = 2; while (taken.has(`${base}(${n})`.toLowerCase())) n++; name = `${base}(${n})`; }
  }
  console.log(JSON.stringify({ at: "invite-accept", code, room: inv.room_id, base, name, renamed }));

  const { data: m, error } = await db.from("members").insert({
    room_id: inv.room_id, user_id: uid, name, rel: body.rel ?? null,
    phone: body.phone ?? null, role: inv.role, consent_at: new Date().toISOString(),
    expires_at: inv.role === "daily" ? inv.member_until : null,   // 일일 도우미: 초대 때 정한 기간까지만
  }).select("id").single();
  if (error) { console.error(JSON.stringify({ at: "invite-accept", code, error: error.message })); return json({ error: /duplicate|unique/i.test(error.message) ? `같은 이름의 가족이 이미 있어요. ‘${base}(딸)’처럼 구분을 붙여 다시 눌러 주세요` : error.message }, /duplicate|unique/i.test(error.message) ? 409 : 500); }

  await db.from("invites").update({ used_at: new Date().toISOString() }).eq("id", inv.id);
  return json({ room_id: inv.room_id, member_id: m.id, role: inv.role, name, renamed, moved, expires_at: inv.role === "daily" ? inv.member_until : null });
});
