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

  async function subscription() {
    const reg = await navigator.serviceWorker.ready;
    return reg.pushManager.getSubscription();
  }

  /* 돌려주는 값: { ok, reason }  reason: 'granted' | 'denied' | 'default' | 'unsupported' | 'save_failed' | 'subscribe_failed' */
  async function enable() {
    if (!supported()) return { ok: false, reason: 'unsupported' };
    let p = Notification.permission;
    if (p !== 'granted') { try { p = await Notification.requestPermission(); } catch (_) { p = 'denied'; } }
    if (p !== 'granted') return { ok: false, reason: p };
    let sub;
    try {
      const reg = await navigator.serviceWorker.ready;
      sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(cfg().VAPID_PUBLIC_KEY) });
    } catch (e) { console.warn('[곁에 push] subscribe', e?.message || e); return { ok: false, reason: 'subscribe_failed' }; }
    const ok = await window.DB.savePushSubscription(sub);
    return { ok, reason: ok ? 'granted' : 'save_failed' };
  }

  /* 조용히 구독 유지. 허용 전이면 아무것도 하지 않는다 */
  let lastAt = 0, lastOk = false;
  async function sync() {
    if (!supported() || Notification.permission !== 'granted') return false;
    lastAt = Date.now();
    try {
      const sub = await subscription();
      lastOk = sub ? await window.DB.savePushSubscription(sub) : (await enable()).ok;
    } catch (e) { console.warn('[곁에 push] sync', e?.message || e); lastOk = false; }
    return lastOk;
  }
  /* 앱이 앞으로 올 때: 5분 지났거나 직전 저장이 실패했으면 다시 맞춘다. 돌려주는 값: true/false, 건너뛰면 null */
  async function resync() {
    if (!supported() || Notification.permission !== 'granted') return null;
    if (lastOk && Date.now() - lastAt < 5 * 60e3) return null;
    return sync();
  }
  /* 알림 끄기: 폰의 구독을 해제하고 서버 행을 지운다. 권한 자체는 남아 '켜기'로 바로 되살릴 수 있다 */
  async function disable() {
    let ok = true;
    /* 서비스 워커가 없으면 ready 가 끝나지 않으므로 3초만 기다린다 (끄기 화면이 멈추지 않게) */
    const soon = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
    try { const sub = supported() ? await soon(subscription(), 3000) : null; if (sub) await sub.unsubscribe(); } catch (e) { console.warn('[곁에 push] unsubscribe', e?.message || e); }
    try { ok = await window.DB.removePushSubscriptions(); } catch (_) { ok = false; }
    lastOk = false;
    return ok;
  }

  return { supported, permission, enable, sync, resync, disable, iosNeedsInstall };
})();
