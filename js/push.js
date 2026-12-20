/* 곁에 — 푸시 알림 (Phase 1-5, design.md §4)
   - "알림 받기": 권한 요청 → 서비스 워커 구독 → push_subscriptions 에 저장 (DB.savePushSubscription)
   - 앱을 열 때마다 sync(): 이미 허용했으면 구독을 다시 저장해 죽은 구독을 되살린다
   - 2026-11-10: 앱이 앞으로 올 때마다 resync() — 5분에 한 번, 직전에 실패했으면 바로. 아이폰 홈 화면 앱은 홈으로 나가도 안 꺼져서
     "열 때 한 번"만으로는 한 번 실패한 폰이 영영 저장을 못 했다. disable(): 가족 화면 '알림 끄기'
   - 아이폰은 홈 화면에 설치한 뒤에만 가능. 시연(?demo)에서는 쓰지 않는다 */
window.Push = (() => {
  const cfg = () => window.GYEOTAE_CONFIG || {};
  const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  /* 아이폰 사파리 탭에서는 PushManager 자체가 없다. 홈 화면 앱이어야 한다 */
  const iosNeedsInstall = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) && !(matchMedia('(display-mode: standalone)').matches || navigator.standalone === true);
  const permission = () => supported() ? Notification.permission : 'unsupported';

  function b64ToU8(s) {
    const pad = '='.repeat((4 - s.length % 4) % 4);
    const raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(raw, c => c.charCodeAt(0));
  }

  /* 2026-12-20: 단계마다 시간 제한. 전에는 켜기에 제한이 없어 서비스 워커 준비가 늦은 폰에서 로딩이 끝나지 않았다.
     폰의 허용 창만은 제한하지 않는다(사람이 고르는 중일 수 있어서) */
  const LIMIT = { ready: 8000, subscribe: 12000, save: 10000 };
  const limit = (p, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('timeout')), ms); p.then(v => { clearTimeout(t); ok(v); }, e => { clearTimeout(t); no(e); }); });

  /* 서비스 워커 준비. 앱을 열 때 등록이 실패했을 수 있어(설치 중 인터넷 끊김) 등록이 없으면 한 번 더 시도한다 */
  async function registration() {
    try { if (!(await navigator.serviceWorker.getRegistration())) navigator.serviceWorker.register('/sw.js').catch(() => {}); } catch (_) {}
    return limit(navigator.serviceWorker.ready, LIMIT.ready);
  }

  /* 사용자가 '끄기'를 누르면 off = true. 진행 중이던 켜기·자동 등록은 늦게 끝나더라도 스스로 되돌린다
     (전에는 늦게 끝난 자동 등록이 '끔'을 덮어써 서버에 등록이 다시 생겼다) */
  let off = false, disabling = false;
  async function undo(sub) {
    try { await sub.unsubscribe(); } catch (_) {}
    try { await window.DB.removePushSubscriptions(); } catch (_) {}
  }

  /* 구독을 찾거나 새로 만들어 서버에 저장. 돌려주는 값: enable 과 같다 */
  async function register() {
    let reg, sub;
    try { reg = await registration(); } catch (e) { console.warn('[곁에 push] ready', e?.message || e); return { ok: false, reason: off ? 'cancelled' : 'not_ready' }; }
    if (off) return { ok: false, reason: 'cancelled' };
    try {
      sub = await limit(reg.pushManager.getSubscription(), LIMIT.ready);
      if (off) return { ok: false, reason: 'cancelled' };
      if (!sub) {
        const p = reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(cfg().VAPID_PUBLIC_KEY) });
        p.then(s => { if (off) undo(s); }, () => {});   // 시간 제한 뒤에 늦게 만들어져도 '끔'이면 되돌린다
        sub = await limit(p, LIMIT.subscribe);
      }
    } catch (e) { console.warn('[곁에 push] subscribe', e?.message || e); return { ok: false, reason: off ? 'cancelled' : e?.message === 'timeout' ? 'subscribe_timeout' : 'subscribe_failed' }; }
    if (off) return { ok: false, reason: 'cancelled' };
    let ok = false;
    try {
      const p = window.DB.savePushSubscription(sub);
      p.then(() => { if (off) undo(sub); }, () => {});
      ok = await limit(p, LIMIT.save);
    } catch (e) { console.warn('[곁에 push] save', e?.message || e); }
    if (off) return { ok: false, reason: 'cancelled' };
    return { ok, reason: ok ? 'granted' : 'save_failed' };
  }

  /* 허용 묻기 (2026-12-20). 삼성 인터넷으로 설치한 앱은 새 방식(Promise)에 끝까지 답하지 않는 결함이 있다
     (github.com/SamsungInternet/support/issues/123). 그래서 옛 방식(콜백)으로도 받고, 권한 값이 바뀌는지도 0.5초마다 본다.
     삼성 인터넷은 3초 동안 답이 없으면 구독을 시도해 본다 — 그때 허용 창을 띄우기도 한다는 보고가 있다 */
  const SAMSUNG = /SamsungBrowser/i.test(navigator.userAgent);
  function askPermission() {
    return new Promise(done => {
      let over = false, poll, tryT;
      const fin = v => { if (over) return; over = true; clearInterval(poll); clearTimeout(tryT); done(v || Notification.permission); };
      poll = setInterval(() => { if (Notification.permission !== 'default') fin(Notification.permission); }, 500);
      setTimeout(() => clearInterval(poll), 120000);
      if (SAMSUNG) tryT = setTimeout(async () => {
        try {
          const reg = await registration(); if (over || off) return;
          const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(cfg().VAPID_PUBLIC_KEY) });
          if (off) undo(sub); else fin('granted');
        } catch (e) { console.warn('[곁에 push] ask by subscribe', e?.message || e); }
      }, 3000);
      try { const p = Notification.requestPermission(fin); if (p && p.then) p.then(fin, () => fin('denied')); } catch (_) { fin('denied'); }
    });
  }

  /* 사용자가 '받기'를 누름. 돌려주는 값: { ok, reason }
     reason: 'granted' | 'denied' | 'default' | 'unsupported' | 'not_ready' | 'subscribe_timeout' | 'subscribe_failed' | 'save_failed' | 'cancelled'
     onGranted: 폰이 허용된 순간 (화면의 기다림 시계를 이때부터 다시 잰다) */
  async function enable(onGranted) {
    if (!supported()) return { ok: false, reason: 'unsupported' };
    off = false;
    let p = Notification.permission;
    if (p !== 'granted') p = await askPermission();
    if (p !== 'granted') return { ok: false, reason: p };
    if (off) return { ok: false, reason: 'cancelled' };
    if (onGranted) onGranted();
    const r = await register();
    lastAt = Date.now(); lastOk = r.ok;
    return r;
  }

  /* 조용히 구독 유지. 허용 전이거나 끄는 중이면 아무것도 하지 않는다. 돌려주는 값: true/false, 건너뛰면 null */
  let lastAt = 0, lastOk = false;
  async function sync() {
    if (!supported() || Notification.permission !== 'granted') return false;
    if (disabling) return null;
    off = false;
    lastAt = Date.now();
    const r = await register();
    if (r.reason === 'cancelled') return null;
    lastOk = r.ok;
    return lastOk;
  }
  /* 앱이 앞으로 올 때: 5분 지났거나 직전 저장이 실패했으면 다시 맞춘다. 돌려주는 값: true/false, 건너뛰면 null */
  async function resync() {
    if (!supported() || Notification.permission !== 'granted') return null;
    if (lastOk && Date.now() - lastAt < 5 * 60e3) return null;
    return sync();
  }
  /* 알림 끄기: 서버 행을 먼저 지우고, 지워졌을 때만 폰의 구독을 해제한다. 실패하면 켜진 그대로라 화면과 실제가 어긋나지 않는다.
     권한 자체는 남아 '켜기'로 바로 되살릴 수 있다 */
  async function disable() {
    off = true; disabling = true;
    try {
      let ok = false;
      try { ok = await limit(window.DB.removePushSubscriptions(), LIMIT.save); } catch (e) { console.warn('[곁에 push] remove', e?.message || e); }
      if (!ok) { off = false; return false; }
      try { const reg = supported() ? await limit(navigator.serviceWorker.ready, 3000) : null; const sub = reg && await limit(reg.pushManager.getSubscription(), 3000); if (sub) await limit(sub.unsubscribe(), 3000); } catch (e) { console.warn('[곁에 push] unsubscribe', e?.message || e); }
      lastOk = false;
      return true;
    } finally { disabling = false; }
  }

  return { supported, permission, enable, sync, resync, disable, iosNeedsInstall };
})();
