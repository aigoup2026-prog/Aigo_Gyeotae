/* 곁에 — Supabase 연결 (design.md §1)
   실사용 모드에서만 동작해요. 시연(?demo)은 서버를 건드리지 않아요.
   - 익명 로그인으로 세션을 만들고 window.sb 에 클라이언트를 둬요
   - 세션은 브라우저(홈 화면 앱) 저장소에 남아요. 아이폰은 홈 화면 앱에서 가입해야 유지돼요 */
(function () {
  const cfg = window.GYEOTAE_CONFIG;
  const isDemo = new URLSearchParams(location.search).has('demo');
  if (isDemo || !cfg || !window.supabase) { window.sb = null; window.sbReady = Promise.resolve(null); return; }

  /* 로그인 차례 잡기 (2026-11-17): 기본값은 같은 주소의 모든 창이 하나의 '차례'를 나눠 써요(navigator.locks).
     안드로이드 태블릿에서 뒤에 남은 곁에 창이 차례를 쥔 채 멈춰, 새로 연 홈 화면 앱이 서버에 요청도 못 하고 기다렸어요
     (모든 앱을 닫으니 풀림). 곁에는 기기마다 앱 하나만 쓰므로 창끼리 차례를 잡지 않고 바로 실행해요.
     이 앱 안의 순서는 라이브러리가 따로 지켜요(pendingInLock 대기열) */
  const appOnlyLock = (_name, _acquireTimeout, fn) => fn();
  const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, lock: appOnlyLock },
  });
  window.sb = sb;
  /* 토큰이 갱신되면 Realtime에도 다시 넣어요 (안 그러면 한 시간 뒤 실시간 반영이 끊겨요) */
  sb.auth.onAuthStateChange((_e, session) => { if (session) { try { sb.realtime.setAuth(session.access_token); } catch (_) {} } });

  /* 세션이 없으면 익명으로 만들어요. 돌아오는 값: { user } 또는 null(실패) */
  window.sbReady = (async () => {
    try {
      const { data: { session } } = await sb.auth.getSession();
      if (session) return { user: session.user };
      const { data, error } = await sb.auth.signInAnonymously();
      if (error) { console.warn('[곁에] 익명 로그인 실패:', error.message); return null; }
      return { user: data.user };
    } catch (e) { console.warn('[곁에] Supabase 연결 실패:', e); return null; }
  })();
})();
