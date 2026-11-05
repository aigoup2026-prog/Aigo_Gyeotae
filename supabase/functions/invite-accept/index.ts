// invite-accept — 초대 코드로 가족방 들어가기 (design.md §4)
// 입력: { code, name, rel, phone, consent: true }
// 동작: invites 확인(미사용·미만료) → members insert(service_role) → used_at
//       → 주 간병인에게 '새 구성원' 푸시는 DB 트리거(pg_net)가 처리 (Phase 1-5)
// 출력: { room_id, member_id, role }
// 상태: 2026-11-03 초안, 배포·테스트 안 됨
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
  if (!inv) return json({ error: "없는 초대 코드예요" }, 404);
  if (inv.used_at) return json({ error: "이미 쓴 초대 링크예요. 새 링크를 받아 주세요" }, 409);
  if (new Date(inv.expires_at) < new Date()) return json({ error: "기한이 지난 초대 링크예요" }, 410);

  // 이미 그 방 구성원이면 코드만 소비하고 그대로 반환
  const { data: existing } = await db.from("members").select("id, role").eq("room_id", inv.room_id).eq("user_id", uid).maybeSingle();
  if (existing) {
    await db.from("invites").update({ used_at: new Date().toISOString() }).eq("id", inv.id);
    return json({ room_id: inv.room_id, member_id: existing.id, role: existing.role });
  }

  const { data: m, error } = await db.from("members").insert({
    room_id: inv.room_id, user_id: uid, name: body.name, rel: body.rel ?? null,
    phone: body.phone ?? null, role: inv.role, consent_at: new Date().toISOString(),
    expires_at: inv.role === "daily" ? inv.member_until : null,   // 일일 도우미: 초대 때 정한 기간까지만
  }).select("id").single();
  if (error) return json({ error: error.message }, 500);

  await db.from("invites").update({ used_at: new Date().toISOString() }).eq("id", inv.id);
  return json({ room_id: inv.room_id, member_id: m.id, role: inv.role, expires_at: inv.role === "daily" ? inv.member_until : null });
});
