// card-share — 돌봄 카드 공유 링크 (design.md §4)
// issue: 가족방 구성원이 기간(1·3·7일)을 골라 링크 코드를 만든다. 기한은 그날 KST 밤 11:59까지.
// read : 링크를 받은 사람이 ?card=코드 로 열면 그 가족방의 카드만 읽기 전용으로 돌려준다. 로그인 불필요.
//        care_card_links 는 RLS 만 켜고 정책이 없어 클라이언트가 직접 읽을 수 없다 → 여기(service_role)서만 확인한다.
// 입력: { action: 'issue', days } | { action: 'read', code }
// 상태: 2026-11-05 작성 (Phase 2-4)
import { admin, callerUid, cors, json } from "../_shared/supabase.ts";

const DAYS = [1, 3, 7];
/* 코드: 영문 소문자+숫자 12자리 (주소에 그대로 들어간다) */
function code12() {
  const abc = "abcdefghijklmnopqrstuvwxyz0123456789"; const buf = new Uint8Array(12); crypto.getRandomValues(buf);
  return Array.from(buf, (b) => abc[b % abc.length]).join("");
}
/* days일째 되는 날 KST 23:59:59 = UTC 14:59:59 */
function expiresAt(days: number) {
  const kstNow = new Date(Date.now() + 9 * 3600 * 1000);
  const end = new Date(Date.UTC(kstNow.getUTCFullYear(), kstNow.getUTCMonth(), kstNow.getUTCDate() + days - 1, 23, 59, 59));
  return new Date(end.getTime() - 9 * 3600 * 1000).toISOString();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const body = await req.json().catch(() => ({}));
  const db = admin();

  if (body.action === "issue") {
    const uid = await callerUid(req);
    if (!uid) return json({ error: "로그인이 필요해요" }, 401);
    const days = DAYS.includes(Number(body.days)) ? Number(body.days) : 3;
    const { data: me } = await db.from("members").select("id, room_id, role, expires_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (!me || (me.expires_at && new Date(me.expires_at) < new Date())) return json({ error: "가족방 구성원이 아니에요" }, 403);
    if (!["primary", "admin", "family"].includes(me.role)) return json({ error: "공유 링크는 주 간병인·주 관리자·가족만 만들 수 있어요" }, 403);
    for (let i = 0; i < 5; i++) {
      const code = code12(), expires_at = expiresAt(days);
      const { error } = await db.from("care_card_links").insert({ room_id: me.room_id, code, expires_at, created_by: uid });
      if (!error) return json({ code, expires_at, link: `${Deno.env.get("APP_URL") ?? ""}/?card=${code}` });
      if (!/duplicate/i.test(error.message)) return json({ error: error.message }, 500);
    }
    return json({ error: "링크를 만들지 못했어요. 다시 시도해 주세요" }, 500);
  }

  if (body.action === "read") {
    const code = String(body.code ?? "").trim();
    if (!/^[a-z0-9]{8,16}$/.test(code)) return json({ error: "링크가 올바르지 않아요" }, 400);
    const { data: link } = await db.from("care_card_links").select("room_id, expires_at").eq("code", code).maybeSingle();
    if (!link) return json({ error: "링크가 없거나 닫혔어요" }, 404);
    if (new Date(link.expires_at) < new Date()) return json({ error: "링크를 볼 수 있는 날이 지났어요. 가족에게 새 링크를 부탁해 주세요" }, 410);
    const [{ data: card }, { data: room }, { data: primary }] = await Promise.all([
      db.from("care_card").select("*").eq("room_id", link.room_id).maybeSingle(),
      db.from("rooms").select("patient_name").eq("id", link.room_id).maybeSingle(),
      db.from("members").select("name, phone").eq("room_id", link.room_id).eq("role", "primary").maybeSingle(),
    ]);
    let editor: string | null = null;
    if (card?.updated_by) { const { data: ed } = await db.from("members").select("name").eq("id", card.updated_by).maybeSingle(); editor = ed?.name ?? null; }
    // 건강정보가 담긴 카드 본문은 링크를 아는 사람에게만, 기한 안에만 돌려준다
    return json({ card: card ?? null, editor, pt: room?.patient_name ?? "", me: primary?.name ?? "", mePhone: primary?.phone ?? "", expires_at: link.expires_at });
  }
  return json({ error: "action은 issue 또는 read" }, 400);
});
