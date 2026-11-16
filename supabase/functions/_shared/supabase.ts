// Edge Function 공통: service_role 클라이언트 + 호출자 확인
// 키는 Supabase 대시보드 Edge Function 환경변수에만. 레포에 넣지 않는다.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export const admin = () =>
  createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

/** 호출자의 auth uid. Authorization: Bearer <anon jwt> 가 없으면 null */
export async function callerUid(req: Request): Promise<string | null> {
  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return null;
  const client = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false },
  });
  const { data } = await client.auth.getUser();
  return data.user?.id ?? null;
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...cors },
  });

// supabase-js는 x-client-info 를 함께 보낸다. 빠지면 프리플라이트가 실패해 "Failed to send a request" 가 난다
export const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

/** 숫자 6자리 코드 */
// 999999 는 운영자 페이지 숨은 입구로 예약(2026-11-16) — 초대·재연결 숫자로 나오지 않게 다시 뽑아요
export const code6 = (): string => { let c: string; do { c = String(Math.floor(100000 + Math.random() * 900000)); } while (c === "999999"); return c; };
