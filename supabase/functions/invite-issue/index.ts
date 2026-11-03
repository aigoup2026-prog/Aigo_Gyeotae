// invite-issue — 초대 코드 발급 (design.md §4)
// 입력: { role: 'family' | 'helper' }
// 권한: primary → 둘 다, family·helper → helper만 (brd §2)
// 출력: { code, expires_at, link }
// 상태: 2026-11-03 초안, 배포·테스트 안 됨
import { admin, callerUid, code6, cors, json } from "../_shared/supabase.ts";

const TTL_HOURS = 24;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const uid = await callerUid(req);
  if (!uid) return json({ error: "로그인이 필요해요" }, 401);

  const { role } = await req.json().catch(() => ({}));
  if (role !== "family" && role !== "helper") return json({ error: "role은 family 또는 helper" }, 400);

  const db = admin();
  const { data: me } = await db.from("members").select("id, room_id, role").eq("user_id", uid).maybeSingle();
  if (!me) return json({ error: "가족방 구성원이 아니에요" }, 403);
  if (me.role !== "primary" && role === "family") return json({ error: "가족 초대는 주 간병인만 할 수 있어요" }, 403);

  // 코드 충돌 시 재시도
  for (let i = 0; i < 5; i++) {
    const code = code6();
    const expires_at = new Date(Date.now() + TTL_HOURS * 3600 * 1000).toISOString();
    const { error } = await db.from("invites").insert({ room_id: me.room_id, code, role, expires_at, created_by: uid });
    if (!error) {
      const base = Deno.env.get("APP_URL") ?? "";
      return json({ code, expires_at, link: `${base}/?join=${code}${role === "helper" ? "&as=helper" : ""}` });
    }
    if (!/duplicate/i.test(error.message)) return json({ error: error.message }, 500);
  }
  return json({ error: "코드를 만들지 못했어요. 다시 시도해 주세요" }, 500);
});
