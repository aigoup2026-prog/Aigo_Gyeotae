/* 곁에 — 서버 읽기·쓰기 (design.md §4 "클라이언트 ↔ DB")
   index.html의 S 상태는 그대로 두고, 서버에 닿는 코드는 여기에만 둬요.
   모든 함수는 실패해도 throw 하지 않고 false/null을 돌려줘요. 화면 쪽이 토스트로 알려요.
   1-2: 가족방 만들기 · 내 구성원 행 찾기
   1-3 이후: 오늘 기분, 할 일, 부탁하기 … 순서대로 추가 */
window.DB = (() => {
  const sb = () => window.sb;
  const S = () => window.S;
  const warn = (where, e) => console.warn('[곁에 DB]', where, e?.message || e);

  /* 로그인된 내 uid. 없으면 null */
  async function uid() {
    const r = await window.sbReady;
    return r?.user?.id ?? null;
  }

  /* 내 구성원 행 (room_id, id, role). 서버에 없으면 null */
  async function myMember() {
    const u = await uid(); if (!u || !sb()) return null;
    const { data, error } = await sb().from('members').select('id, room_id, role').eq('user_id', u).maybeSingle();
    if (error) { warn('myMember', error); return null; }
    return data;
  }

  /* 가족방 보장: 이미 있으면 S.room·S.memberId만 채우고, 없으면 rooms → members(primary) 순서로 만든다.
     온보딩 4단계(동의) 직후에 부른다. 돌려주는 값: true/false */
  async function ensureRoom() {
    const s = S(); if (!sb()) return false;
    if (s.room && s.memberId) return true;
    const u = await uid(); if (!u) return false;
    const m = await myMember();
    if (m) { s.room = m.room_id; s.memberId = m.id; return true; }
    const { data: room, error: e1 } = await sb().from('rooms').insert({
      patient_name: s.pt.trim(), patient_rel: s.pRel || null, needs: s.needs || [],
      grade: s.grade || '잘 몰라요', created_by: u,
    }).select('id').single();
    if (e1) { warn('rooms insert', e1); return false; }
    const { data: mem, error: e2 } = await sb().from('members').insert({
      room_id: room.id, user_id: u, name: s.me.trim(), phone: s.mePhone || null,
      role: 'primary', consent_at: new Date().toISOString(),
    }).select('id').single();
    if (e2) { warn('members insert', e2); return false; }
    s.room = room.id; s.memberId = mem.id;
    return true;
  }

  /* 온보딩 끝·프로필 수정 뒤: 가족방·내 정보를 서버에 맞춘다 (실패해도 조용히) */
  async function syncRoom() {
    const s = S(); if (!sb() || !s.room || !s.memberId) return false;
    const [a, b] = await Promise.all([
      sb().from('rooms').update({ patient_name: s.pt.trim(), patient_rel: s.pRel || null, needs: s.needs || [], grade: s.grade || '잘 몰라요' }).eq('id', s.room),
      sb().from('members').update({ name: s.me.trim(), phone: s.mePhone || null }).eq('id', s.memberId),
    ]);
    if (a.error) warn('rooms update', a.error);
    if (b.error) warn('members update', b.error);
    return !a.error && !b.error;
  }

  /* 이 폰의 연결만 끊기: 서버의 members.user_id를 비운다. 가족방·기록은 그대로 (ADR-008) */
  async function detachThisPhone() {
    const s = S(); if (!sb() || !s.memberId) return false;
    const { error } = await sb().from('members').update({ user_id: null }).eq('id', s.memberId);
    if (error) { warn('detach', error); return false; }
    try { await sb().auth.signOut(); } catch (_) {}
    return true;
  }

  return { uid, myMember, ensureRoom, syncRoom, detachThisPhone };
})();
