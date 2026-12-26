// rx-read — 약 표 사진 한 장을 GPT 로 읽는다 (2026-12-27, rx-ai-design.md §4)
// RX_AI_ON 이 1 이 아니거나 아래 비밀값이 하나라도 없으면 꺼진 것으로 본다(why:off). 비밀값은 Supabase Edge secrets 에만.
//   AI_GATEWAY_API_KEY · RX_AI_ON=1 · RX_ROOMS=*(모든 가족방) 또는 가족방id,가족방id(비면 꺼짐) · RX_MODEL · RX_PROVIDER(회사 하나) · RX_CONSENT(동의 문구 버전)
// 입력: { action: 'status' } | { image: '<JPEG base64>' }   출력: { ok:true, rows, more, left } | { ok:false, why }
import { admin, callerUid, cors, json } from "../_shared/supabase.ts";
import { handle, type Env, type Store } from "./core.ts";

const e = (k: string) => (Deno.env.get(k) ?? "").trim();

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (Number(req.headers.get("content-length") ?? 0) > 1_500_000) return json({ ok: false, why: "image" });
  const db = admin();
  const env: Env = { on: e("RX_AI_ON") === "1", rooms: e("RX_ROOMS").split(",").map((s) => s.trim()).filter(Boolean), key: e("AI_GATEWAY_API_KEY"), model: e("RX_MODEL"), provider: e("RX_PROVIDER"), version: e("RX_CONSENT"), dayMax: 10, monthMax: 300 };
  const must = <T>(r: { data: T; error: { message: string } | null }): T => { if (r.error) throw new Error(r.error.message); return r.data; };
  const store: Store = {
    member: async (uid) => must(await db.from("members").select("id, room_id, role, expires_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(1).maybeSingle()),
    consent: async (id) => must(await db.from("ai_consents").select("version, agreed").eq("member_id", id).order("at", { ascending: false }).limit(1).maybeSingle()),
    take: async (room, member, model, d, m) => must(await db.rpc("ai_take", { p_room: room, p_member: member, p_model: model, p_day_max: d, p_month_max: m })),
    done: async (id, v) => { must(await db.from("ai_usage").update(v).eq("id", id)); },
  };
  try {
    const r = await handle(await callerUid(req), await req.json().catch(() => ({})), env, store);
    return json(r.body, r.status);
  } catch (err) {
    console.error("rx-read", (err as Error).message);
    return json({ ok: false, why: "ai" });
  }
});
