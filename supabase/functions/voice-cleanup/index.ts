// voice-cleanup — 90일 지난 목소리 녹음 지우기 (2026-11-17, ADR-020, voice-design.md)
// 호출자: pg_cron → voice_cleanup() → pg_net 만 (매일 KST 04:20). x-push-secret 헤더가 Vault push_hook_secret 과 같아야 한다.
// 동작: care_notes·cheers·minds 에서 voice_path 가 있고 만든 지 N일(기본 90) 지난 행을 찾아
//       Storage(voices)에서 파일을 지우고 voice_path·voice_sec 을 비운다. 글과 행은 그대로 둔다.
//       (Storage 파일은 SQL 로 지우면 실제 파일이 남아서 Storage API 로 지운다)
// 2026-11-25: 마음 날씨 사진(minds.photo_path, photos 버킷, 0038)도 같은 기준으로 지운다
import { admin, cors, json } from "../_shared/supabase.ts";

const TABLES = ["care_notes", "cheers", "minds"] as const;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const secret = Deno.env.get("PUSH_HOOK_SECRET");
  if (!secret || req.headers.get("x-push-secret") !== secret) return json({ error: "forbidden" }, 403);
  const body = await req.json().catch(() => ({}));
  const days = Math.max(1, Math.min(365, Number(body.days) || 90));
  const before = new Date(Date.now() - days * 86400 * 1000).toISOString();
  const db = admin();
  const out: Record<string, number> = {};
  for (const t of TABLES) {
    const { data: rows, error } = await db.from(t).select("id, voice_path").not("voice_path", "is", null).lt("created_at", before).limit(500);
    if (error) { out[t] = -1; continue; }
    const paths = (rows ?? []).map((r) => r.voice_path as string).filter(Boolean);
    if (paths.length) {
      const { error: rmErr } = await db.storage.from("voices").remove(paths);
      if (rmErr) { out[t] = -2; continue; }
      // 빈 목소리 칸만 남으면 '글 또는 목소리' 규칙에 걸리는 행(목소리만 있던 안부·일지)은 글을 남겨 둔다
      for (const r of rows ?? []) {
        const upd: Record<string, unknown> = { voice_path: null, voice_sec: null };
        if (t !== "minds") {
          const { data: cur } = await db.from(t).select("body").eq("id", r.id).maybeSingle();
          if (!cur?.body || !String(cur.body).trim()) upd.body = "(목소리 기록은 90일이 지나 지웠어요)";
        }
        await db.from(t).update(upd).eq("id", r.id);
      }
    }
    out[t] = paths.length;
  }
  { // 마음 날씨 사진 (0038)
    const { data: rows, error } = await db.from("minds").select("id, photo_path").not("photo_path", "is", null).lt("created_at", before).limit(500);
    if (error) out.photos = -1;
    else {
      const paths = (rows ?? []).map((r) => r.photo_path as string).filter(Boolean);
      if (paths.length) {
        const { error: rmErr } = await db.storage.from("photos").remove(paths);
        if (rmErr) out.photos = -2;
        else { await db.from("minds").update({ photo_path: null }).in("id", (rows ?? []).map((r) => r.id)); out.photos = paths.length; }
      } else out.photos = 0;
    }
  }
  return json({ ok: true, days, removed: out });
});
