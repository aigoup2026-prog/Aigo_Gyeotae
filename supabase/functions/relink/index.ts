// relink — 엄마 폰 다시 연결 (design.md §4)
// issue : 가족·돌봄 도우미(또는 주 간병인)가 자기 가족방의 6자리 코드를 만든다. 10분, 1회용
// verify: 새 폰(새 익명 계정)이 코드를 넣으면, 그 가족방의 주 간병인 행(members.role='primary')의 user_id 를
//         이 계정으로 바꾼다. 예전 폰은 자동으로 떨어진다. 기록은 그대로.
//         2026-11-17: 숫자에 member_id 가 있으면(운영자 페이지에서 만든 숫자) 그 구성원 자리로 잇는다. 응답에 role·name.
// 입력: { action: 'issue' } | { action: 'verify', code }
// 상태: 2026-11-03 작성 (Phase 2-8을 앞당김, 사용자 요청)
import { admin, callerUid, code6, cors, json } from "../_shared/supabase.ts";

const TTL_MIN = 10;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const body = await req.json().catch(() => ({}));
  const db = admin();

  /* peek: 이 6자리가 무엇인지 (초대 코드인지, 재연결 숫자인지). 두 입력 화면이 서로 헷갈리지 않게.
     2026-11-10: 로그인 없이도 답한다 — 익명 로그인이 아직 안 끝난 폰이 401을 받고 "없는 숫자"로 보던 문제. 결과는 로그에 남긴다 */
  if (body.action === "peek") {
    const code = String(body.code ?? "").trim();
    if (!/^\d{6}$/.test(code)) return json({ kind: "none" });
    const now = new Date();
    const { data: rc } = await db.from("relink_codes").select("expires_at, used_at").eq("code", code).maybeSingle();
    let out: Record<string, unknown> = { kind: "none" };
    if (rc) out = { kind: "relink", usable: !rc.used_at && new Date(rc.expires_at) > now };
    else {
      const { data: inv } = await db.from("invites").select("role, expires_at, used_at").eq("code", code).maybeSingle();
      if (inv) out = { kind: "invite", role: inv.role, usable: !inv.used_at && new Date(inv.expires_at) > now };
    }
    console.log(JSON.stringify({ at: "relink-peek", code, ...out }));
    return json(out);
  }

  const uid = await callerUid(req);
  if (!uid) return json({ error: "로그인이 필요해요" }, 401);

  if (body.action === "issue") {
    const { data: me } = await db.from("members").select("id, room_id, role, expires_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (!me || (me.expires_at && new Date(me.expires_at) < new Date())) return json({ error: "가족방 구성원이 아니에요" }, 403);
    if (!["primary", "admin", "family"].includes(me.role)) return json({ error: "재연결 숫자는 주 간병인·주 관리자·가족만 만들 수 있어요" }, 403);
    for (let i = 0; i < 5; i++) {
      const code = code6();
      const expires_at = new Date(Date.now() + TTL_MIN * 60 * 1000).toISOString();
      const { error } = await db.from("relink_codes").insert({ room_id: me.room_id, code, expires_at, created_by: uid });
      if (!error) return json({ code, expires_at });
      if (!/duplicate/i.test(error.message)) return json({ error: error.message }, 500);
    }
    return json({ error: "숫자를 만들지 못했어요. 다시 시도해 주세요" }, 500);
  }


  if (body.action === "verify") {
    const code = String(body.code ?? "").trim();
    if (!/^\d{6}$/.test(code)) return json({ error: "6자리 숫자를 넣어 주세요" }, 400);
    const { data: rc } = await db.from("relink_codes").select("*").eq("code", code).is("used_at", null).maybeSingle();
    if (!rc) {
      // 초대 코드를 넣은 경우를 따로 알려 준다 (가장 흔한 실수)
      const { data: inv } = await db.from("invites").select("id").eq("code", code).maybeSingle();
      if (inv) return json({ error: "이 숫자는 가족 초대 코드예요. 엄마 폰을 다시 연결하려면 가족 화면의 ‘엄마 폰 다시 연결하기’에서 받은 숫자를 넣어 주세요", kind: "invite" }, 409);
      return json({ error: "숫자가 맞지 않아요. 가족에게 새 숫자를 받아 주세요" }, 404);
    }
    if (new Date(rc.expires_at) < new Date()) return json({ error: "10분이 지났어요. 가족에게 새 숫자를 받아 주세요" }, 410);

    // 이을 자리: 숫자에 적힌 구성원, 없으면 그 방 주 간병인
    const q = db.from("members").select("id, role, name, expires_at").eq("room_id", rc.room_id);
    const { data: primary } = rc.member_id ? await q.eq("id", rc.member_id).maybeSingle() : await q.eq("role", "primary").maybeSingle();
    if (!primary) return json({ error: rc.member_id ? "이 숫자의 구성원이 가족방에 없어요. 새 숫자를 받아 주세요" : "이 가족방에 주 간병인이 없어요" }, 409);
    if (primary.expires_at && new Date(primary.expires_at) < new Date()) return json({ error: "함께하는 기간이 끝난 자리예요. 가족에게 새 초대를 받아 주세요" }, 410);

    // 이 계정이 같은 방에 가족·도우미로 잘못 들어가 있었다면(초대 코드로 가입한 실수) 그 행은 지운다
    await db.from("members").delete().eq("user_id", uid).eq("room_id", rc.room_id).neq("id", primary.id);
    // 다른 방에 구성원으로 남아 있으면 떼어 낸다 (한 계정 = 한 자리)
    await db.from("members").update({ user_id: null }).eq("user_id", uid).neq("id", primary.id);
    const { error } = await db.from("members").update({ user_id: uid, last_seen_at: new Date().toISOString() }).eq("id", primary.id);
    if (error) return json({ error: error.message }, 500);
    await db.from("relink_codes").update({ used_at: new Date().toISOString() }).eq("id", rc.id);
    return json({ room_id: rc.room_id, member_id: primary.id, role: primary.role, name: primary.name });
  }

  return json({ error: "action은 issue 또는 verify" }, 400);
});
