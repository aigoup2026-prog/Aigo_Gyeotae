// invite-issue — 초대 코드 발급 (design.md §4)
// 입력: { role: 'family' | 'helper' | 'daily', days?: 1|3|7 (daily 만) }
// 권한(역할 5개, 2026-11-05): 관리자(primary·admin) → 전부, family → helper·daily, helper·daily → 불가
// R2(2026-11-14): 가족 초대(role 'family')는 'admin' 값으로 저장한다 — 가족 전원이 관리 권한. helper·daily는 화면에서 빠졌지만 함수는 그대로
// 출력: { code, expires_at, link }
// 상태: 2026-11-03 초안, 배포·테스트 안 됨
import { admin, callerUid, code6, cors, json } from "../_shared/supabase.ts";

const TTL_HOURS = 24;
const MANAGER = ["primary", "admin"];           // 관리자: 주 간병인·주 관리자
const EDITOR = ["primary", "admin", "family"];   // 편집 역할
const alive = (m: { expires_at?: string | null }) => !m.expires_at || new Date(m.expires_at) > new Date();
const DAYS = [1, 3, 7];
/* days일째 되는 날 KST 23:59:59 */
function untilKst(days: number) {
  const kstNow = new Date(Date.now() + 9 * 3600 * 1000);
  const end = new Date(Date.UTC(kstNow.getUTCFullYear(), kstNow.getUTCMonth(), kstNow.getUTCDate() + days - 1, 23, 59, 59));
  return new Date(end.getTime() - 9 * 3600 * 1000).toISOString();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const uid = await callerUid(req);
  if (!uid) return json({ error: "로그인이 필요해요" }, 401);

  const { role, days } = await req.json().catch(() => ({}));
  if (!["family", "helper", "daily"].includes(role)) return json({ error: "role은 family · helper · daily 중 하나" }, 400);

  const db = admin();
  const { data: me } = await db.from("members").select("id, room_id, role, expires_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!me || !alive(me)) return json({ error: "가족방 구성원이 아니에요" }, 403);
  if (!EDITOR.includes(me.role)) return json({ error: "초대는 주 간병인·주 관리자·가족만 할 수 있어요" }, 403);
  if (role === "family" && !MANAGER.includes(me.role)) return json({ error: "가족 초대는 주 간병인·주 관리자만 할 수 있어요" }, 403);
  const member_until = role === "daily" ? untilKst(DAYS.includes(Number(days)) ? Number(days) : 1) : null;

  // 코드 충돌 시 재시도
  for (let i = 0; i < 5; i++) {
    const code = code6();
    const expires_at = new Date(Date.now() + TTL_HOURS * 3600 * 1000).toISOString();
    const { error } = await db.from("invites").insert({ room_id: me.room_id, code, role: role === "family" ? "admin" : role, expires_at, created_by: uid, member_until });
    if (!error) {
      const base = Deno.env.get("APP_URL") ?? "";
      return json({ code, expires_at, member_until, link: `${base}/?join=${code}${role === "family" ? "" : "&as=" + role}` });
    }
    if (!/duplicate/i.test(error.message)) return json({ error: error.message }, 500);
  }
  return json({ error: "코드를 만들지 못했어요. 다시 시도해 주세요" }, 500);
});
