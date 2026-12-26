/* 곁에 — 서버 읽기·쓰기 (design.md §4 "클라이언트 ↔ DB")
   index.html의 S 상태와 화면은 그대로 두고, 서버에 닿는 코드는 여기에만 둬요.
   원칙
   - 서버가 기준. 스냅샷을 받아 S.tasks/S.done/S.news/S.pick/FAM 을 프로토타입과 같은 모양으로 다시 만든다.
     화면은 배열 인덱스로 할 일을 가리키므로, 인덱스는 화면 안에서만 쓰고 서버에는 uuid(task.id)로 쓴다.
   - "오늘"은 서버 날짜 규칙(KST)과 같게 isoDay(0) 기준. 날짜가 바뀌면 다시 로드한다.
   - 모든 함수는 throw 하지 않고 false/null을 돌려줘요. 화면 쪽이 토스트로 알려요.
   - 시연(?demo)에서는 window.sb 가 null 이라 전부 no-op.
   단계: 1-2 가족방 · 1-3 오늘 기분·할 일·부탁 · 1-4 도와주세요 · 2-1 이번 주 당번(slots) · 2-4 돌봄 카드(care_card)+공유 링크 · 2-5 안부(cheers) · 2-6 쉼(rest_requests) · 2-7 무소식 시각(rooms.no_news_at) · 역할 5개·방 관리(0018) · 캘린더 구독 주소(calendar-feed) */
window.DB = (() => {
  const sb = () => window.sb;
  const S = () => window.S;
  const warn = (where, e) => console.warn('[곁에 DB]', where, e?.message || e);
  let members = [];           // 서버 구성원 행 (id, user_id, name, rel, phone, role)
  let channel = null, reloadT = null, loading = false;

  /* ───────── 기본 ───────── */
  /* 내 계정 id. "처음부터 다시 시작"으로 로그아웃한 뒤에는 처음 로그인 결과(sbReady)가 낡은 값이라,
     지금 세션을 다시 확인하고 없으면 익명으로 새로 로그인한다 (2026-11-06: 로그아웃 뒤 가족방 만들기가 RLS로 실패하던 버그) */
  let signedOut = false;   // detachThisPhone 이 로그아웃했을 때만 true → 그때만 새 익명 로그인 (일시적 세션 누락으로 계정이 바뀌지 않게)
  /* 2026-11-17: 폰에서 로그인·서버 요청이 응답 없이 멈추면 '숫자를 확인하고 있어요'가 끝없이 돌았다(안드로이드 태블릿 홈 화면 앱).
     로그인과 Edge 함수 기다림에 시간 제한을 둔다 — 넘으면 오류로 돌려주고 화면이 안내 문구를 띄운다 */
  const LIMIT_MS = 15000;
  const SLOW = '서버 응답이 늦어요. 앱을 닫았다 다시 열고 한 번 더 눌러 주세요';
  const timed = (p, ms = LIMIT_MS) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
  /* Edge 함수 부르기 — 시간 제한 + 예외도 { error } 로 돌려줘요 (fnError 가 message 를 읽어요) */
  const invoke = (fn, body) => timed(sb().functions.invoke(fn, { body }))
    .catch(e => ({ data: null, error: { message: e?.message === 'timeout' ? SLOW : (e?.message || '알 수 없는 오류') } }));

  async function uid() {
    try {
      const r = await timed(window.sbReady);
      const { data: { session } } = await timed(sb().auth.getSession());
      if (session) return session.user.id;
      if (!signedOut && r?.user?.id) return r.user.id;
      const { data, error } = await timed(sb().auth.signInAnonymously());
      signedOut = false;
      if (error) { warn('anon sign-in', error); return null; }
      return data.user?.id ?? null;
    } catch (e) { warn('uid', e); return null; }
  }

  /* 서버 함수(Edge)를 부르기 전 확인용 문구 — uid() 가 로그인 상태를 맞춰 주지 못했을 때 */
  const NO_LOGIN = '로그인하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요';

  async function myMember() {
    const u = await uid(); if (!u || !sb()) return null;
    const { data, error } = await sb().from('members').select('id, room_id, role, name, expires_at').eq('user_id', u).order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (error) { warn('myMember', error); return null; }
    return data;
  }

  /* 가족방 보장 (온보딩 4단계 직후) */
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

  /* 이 폰 빼기 (ADR-008): 가족방·기록은 그대로.
     - 주 간병인: members.user_id 만 비운다 (재연결로 복구)
     - 가족·도우미: 자기 행을 지운다 (다시 들어오려면 새 초대). 기록이 그 행을 참조해 못 지우면 user_id 만 비운다 */
  async function detachThisPhone() {
    const s = S(); if (!sb() || !s.memberId) return false;
    stop();
    /* 이 기기의 푸시 구독 행을 먼저 지운다(아직 구성원이라 RLS가 허용). 남겨 두면 같은 폰이 다음 방에서 구독을 다시 저장할 때
       endpoint가 겹쳐 옛 방 행을 고치려다 RLS에 막혀 알림을 못 받는다(2026-11-10). 폰의 구독 자체는 남아 다음 방에서 다시 저장된다 */
    const { error: subErr } = await sb().from('push_subscriptions').delete().eq('member_id', s.memberId);
    if (subErr) warn('detach(push_subscriptions)', subErr);
    if (s.role !== 'carer') {
      const { error: delErr } = await sb().from('members').delete().eq('id', s.memberId);
      if (!delErr) { try { await sb().auth.signOut(); signedOut = true; } catch (_) {} return true; }
      warn('detach(delete → fallback)', delErr);
    }
    const { error } = await sb().from('members').update({ user_id: null }).eq('id', s.memberId);
    if (error) { warn('detach', error); return false; }
    try { await sb().auth.signOut(); signedOut = true; } catch (_) {}
    return true;
  }

  /* ───────── 스냅샷 → S ───────── */
  const nameOf = id => members.find(m => m.id === id)?.name || null;
  const KIND_IN = { ok: 'ok', hard: 'tired' }, KIND_OUT = { ok: 'ok', tired: 'hard' };
  // 반복: 서버 repeat/dow ↔ 프로토타입 r 텍스트('', '매일', '매주 월·수'). dow는 WEEK 순서(0=월 … 6=일)
  const repText = r => r.repeat === 'daily' ? '매일' : r.repeat === 'dow' ? '매주 ' + (r.dow || []).map(i => WEEK[i]).join('·') : '';
  const repOut = t => t.r === '매일' ? { repeat: 'daily', dow: [] }
    : t.r && t.r.startsWith('매주') ? { repeat: 'dow', dow: t.r.slice(3).split('·').map(d => WEEK.indexOf(d)).filter(i => i >= 0) }
    : { repeat: 'none', dow: [] };

  // 당번 날짜: 만든 날(KST)부터 그 요일이 처음 오는 날. dow 0=월 … 6=일, getDay() 0=일 … 6=토
  const slotDate = r => { const c = new Date(r.created_at); const made = c.toLocaleDateString('sv', { timeZone: 'Asia/Seoul' });
    const [y, m, d] = made.split('-').map(Number); const x = new Date(y, m - 1, d); const want = (r.dow + 1) % 7;
    x.setDate(x.getDate() + ((want - x.getDay() + 7) % 7)); return isoOf(x); };
  const dayKeyOf = iso => { const [y, m, d] = iso.split('-').map(Number); return `${y}-${m}-${d}`; };

  /* 돌봄 카드(2-4): 서버 행 ↔ 프로토타입 S.card
     칸은 설계 그대로 두고 모양만 맞춘다: meds jsonb = { items:[[약,시간]], note:'보관 위치' }, routine text = [[시간,할 일]] JSON 문자열,
     when_anxious=calm, likes=like, avoid, contacts jsonb=[[이름,번호]]. 수정자·시각은 updated_by·updated_at */
  /* 약 줄 셋째 칸: 처방전에서 넣은 약의 숨은 표시({src:'rx', batch, cat …}). 다시 읽을 때 버리지 않아요(처방전 5단계) */
  const medRows = v => pairs(v).map((r, i) => { const x = (Array.isArray(v) ? v : [])[i]; return x && x[2] && typeof x[2] === 'object' && !Array.isArray(x[2]) ? [r[0], r[1], x[2]] : r; });
  const pairs = v => { try { const a = typeof v === 'string' ? JSON.parse(v) : v; return Array.isArray(a) ? a.map(x => [String(x[0] ?? ''), String(x[1] ?? '')]) : []; } catch (_) { return []; } };
  function cardIn(row, who) {
    const meds = row.meds && !Array.isArray(row.meds) ? row.meds : { items: row.meds || [], note: '' };
    return { meds: medRows(meds.items), medNote: meds.note || '', routine: pairs(row.routine), calm: row.when_anxious || '',
      like: row.likes || '', avoid: row.avoid || '', contacts: pairs(row.contacts),
      edited: row.updated_at ? `${who || '가족'} 님이 ${ago(Date.parse(row.updated_at))} 수정했어요` : null };
  }
  const cardOut = c => ({ meds: { items: c.meds || [], note: c.medNote || '' }, routine: JSON.stringify(c.routine || []), when_anxious: c.calm || null,
    likes: c.like || null, avoid: c.avoid || null, contacts: c.contacts || [] });

  function apply(snap) {
    const s = S(); const today = isoDay(0);
    members = snap.members;
    const me = members.find(m => m.id === s.memberId) || members.find(m => m.user_id === snap.uid);
    const primary = members.find(m => m.role === 'primary');
    if (me) { s.memberId = me.id; }
    // 가족 목록(FAM): primary 제외. 화면은 이름을 키로 써요
    const fam = {}; let first = null;
    members.filter(m => m.role !== 'primary').forEach(m => { fam[m.name] = { rel: m.rel || '', phone: m.phone || '', role: m.role, appLess: !!m.app_less, until: m.expires_at || null, expired: !!m.expires_at && Date.parse(m.expires_at) < Date.now() }; if (m.sos_first) first = m.name; });
    setFam(fam);
    s.members = members.map(m => ({ id: m.id, name: m.name, role: m.role, hasApp: !!m.user_id && !m.app_less, until: m.expires_at || null }));
    s.sosFirst = first; // '도와주세요' 때 먼저 전화할 가족 (members.sos_first)
    if (primary) { s.pt = snap.room.patient_name; s.pRel = snap.room.patient_rel || ''; s.needs = snap.room.needs || []; s.grade = snap.room.grade || ''; s.me = primary.name; if (primary.phone) s.mePhone = primary.phone; }
    if (typeof snap.room.rest_used === 'number') s.restUsed = snap.room.rest_used;   // 올해 쓴 쉬는 날 (rooms.rest_used)
    s.noNewsAt = String(snap.room.no_news_at || '11:00').slice(0, 5);                // 무소식 1단계 시각 (KST, 2-7)
    // 내 역할: primary → 'carer'(프로토타입 이름), 그 밖은 admin·family·helper·daily 그대로. 관리자가 역할을 바꾸면 화면도 따라 바뀐다
    const prevRole = s.role;
    if (me && me.role !== 'primary') { s.role = me.role; s.viewer = me.name; } else if (me) { s.role = 'carer'; }
    if (me && s.obDone && prevRole && prevRole !== s.role && (prevRole === 'carer') !== (s.role === 'carer')) {
      s.screen = s.role === 'carer' ? null : 'child'; s.tab = 'home'; s.ktab = 'home'; s.from = null; s.famEdit = false; s.fe = null;
      setTimeout(() => { const L = ROLE_LABEL[s.role] || '가족', j = (L.charCodeAt(L.length - 1) - 0xAC00) % 28; toast(s.role === 'carer' ? '이제 주 간병인이에요. 오늘 기분과 도와주세요를 보낼 수 있어요' : `이제 ${L}${j === 0 || j === 8 ? '로' : '으로'} 함께해요`); }, 0);
    }

    // 할 일: 서버 순서(created_at)로 배열 재구성. 화면 전용 플래그는 id로 이어 받는다
    const old = new Map((s.tasks || []).filter(t => t.id).map(t => [t.id, t]));
    const kstDay = iso => new Date(iso).toLocaleDateString('sv', { timeZone: 'Asia/Seoul' });
    s.tasks = snap.tasks.map(r => {
      const prev = old.get(r.id) || {};
      const t = { id: r.id, l: r.label, s: r.time_desc || '', r: repText(r), self: !!r.self };
      if (r.date) t.date = r.date;
      if (r.alarm_at) t.alarm = String(r.alarm_at).slice(0, 5);
      if (r.ask_status === 'asked') t.ask = 'open';
      else if (r.ask_status === 'taken') t.ask = nameOf(r.ask_by) || '가족';
      if (prev.justTaken) t.justTaken = true;
      if (r.ask_status === 'asked') t.reads = (snap.reads || []).filter(x => x.task_id === r.id).map(x => nameOf(x.member_id)).filter(Boolean);   // 부탁 읽음: 가족 이름 (0037)
      if (prev._snooze) t._snooze = prev._snooze;
      // "오늘"은 조회 규칙(design §2): 오늘만 할 일은 KST 오늘 만든 것만, 날짜 정한 할 일은 지난 날짜면 끝난 것
      if (r.ended || (r.repeat === 'none' && !r.date && !r.self && kstDay(r.created_at) < today) || (r.date && r.date < today)) t.gone = t.ended = true;
      return t;
    });
    const idx = new Map(s.tasks.map((t, i) => [t.id, i]));
    // 오늘 한 일
    s.done = {};
    snap.done.forEach(d => { const i = idx.get(d.task_id); if (i !== undefined) s.done[i] = true; });
    // 부탁 = fromMom 당번 (할 일에서 파생, slots 행은 없다)
    // 12-05: 며칠 뒤 일의 부탁은 그 요일 당번으로(이번 주 안일 때만), 더 뒤는 달력에서만
    const asks = snap.tasks.filter(r => r.ask_status !== 'none' && !s.tasks[idx.get(r.id)].gone && (!r.date || r.date <= isoDay(6))).map(r => {  // 끝난 할 일의 부탁은 당번에 안 올린다
      const i = idx.get(r.id); const doneToday = s.done[i]; const fu = r.date && r.date > today; const [fy, fm, fd] = fu ? r.date.split('-').map(Number) : [];
      return { d: fu ? KD[new Date(fy, fm - 1, fd).getDay()] : TD, t: fu ? `${fm}/${fd}` : '오늘', w: r.label, who: r.ask_status === 'taken' ? nameOf(r.ask_by) : null,
        mine: r.ask_status === 'taken' && r.ask_by === s.memberId, fromMom: true, taskIdx: i, doneDay: doneToday ? dayKey() : undefined };
    });
    // 이번 주 당번(2-1): slots 행. 요일(dow, 0=월)은 만든 날부터 가장 가까운 그 요일 = 당번 날짜. 지난 날짜는 보이지 않는다(조회 규칙)
    const week = (snap.slots || []).map(r => ({ r, date: slotDate(r) })).filter(x => x.date >= today).map(({ r, date }) => ({
      id: r.id, d: WEEK[r.dow], t: r.part, w: r.label, date,
      who: nameOf(r.assignee), mine: !!r.assignee && r.assignee === s.memberId,
      doneDay: r.done_day ? dayKeyOf(r.done_day) : undefined }));
    const order = WEEK_FROM_TODAY;
    s.slots = week.concat(asks).sort((a, b) => order.indexOf(a.d) - order.indexOf(b.d));
    // 쉼(2-6): 오늘 이후 신청 한 건이 S.restReq. 4단계 완료자는 member_id → 이름. 부탁 할 일은 라벨로 이어 준다
    const rr = snap.rest;
    if (rr) {
      const [y, m, d] = rr.date.split('-').map(Number); const x = new Date(y, m - 1, d); x.setHours(0, 0, 0, 0);
      const ids = Array.isArray(rr.steps_done) ? rr.steps_done.slice(0, 4) : [null, null, null, null]; while (ids.length < 4) ids.push(null);
      const prev = s.restReq && s.restReq.id === rr.id ? s.restReq : {};
      const typing = document.activeElement && document.activeElement.id === 'orgInput';
      const q = Object.assign(prev, { id: rr.id, dateLabel: `${m}/${d}`, ts: x.getTime(), iso: rr.date, kind: rr.kind === 'home' ? 1 : 0,
        by: nameOf(rr.assignee), byId: rr.assignee || null, steps: ids.map(id => id ? (nameOf(id) || '가족') : null), stepIds: ids,
        org: typing ? (prev.org || '') : (rr.org_memo || ''), self: !!rr.assignee && !!primary && rr.assignee === primary.id });
      const ti = s.tasks.findIndex(t => !t.gone && t.l === `쉬는 날 신청 (${q.dateLabel})`); if (ti >= 0) q.taskIdx = ti; else delete q.taskIdx;
      s.restReq = q; s.rest.kind = q.kind; s.rest.asked = !q.self;
    } else if (!s.restReq || s.restReq.id) { s.restReq = null; s.rest.asked = false; }   // 서버에 없으면 비움 (아직 저장 안 된 로컬 신청은 둔다)
    // 안부(2-5): 가족이 남긴 글. 주 간병인 화면은 안 읽은 것(read_at null)을 가족 탭 배지로, 새로 온 것은 강조(fresh)
    const cheersLoaded = !!s._cheersLoaded; s._cheersLoaded = true;   // 처음 읽어 온 안부는 띠 없이
    const known = new Set((s.cheers || []).map(c => c.id));
    s.cheers = (snap.cheers || []).map(r => ({ id: r.id, name: nameOf(r.from_member) || '가족', text: r.body || '', at: Date.parse(r.created_at), read: !!r.read_at, vpath: r.voice_path || null, vsec: r.voice_sec || 0 }));
    if (s.role === 'carer') {
      s.unread = s.cheers.filter(c => !c.read).length;
      const fresh = s.cheers.find(c => !c.read && !known.has(c.id));
      if (fresh) { fresh.anim = true; s.freshCheer = fresh; if (cheersLoaded && window.cheerBanner) setTimeout(() => window.cheerBanner(fresh), 60); }   // 12-08 안부 도착 띠: 앱을 보는 중에 새로 온 것만
      else if (s.freshCheer && !s.cheers.some(c => c.id === s.freshCheer.id)) s.freshCheer = null;
    }
    // 마음 날씨(minds_shared 뷰 최근 7일). '가족에게 보여 주기'는 가장 최근 기록의 share 가 지금 설정(v3 는 이 스위치 하나로 이번 주 전체를 보여 줌, 2026-11-14).
    // 가족: 켜져 있으면 이번 주 마음 값(v)을 보여 주고, 한 마디는 그 기록을 공유했을 때만(뷰가 가림). 꺼져 있으면 값도 가린다
    { const carer = s.role === 'carer'; const rows = snap.minds || [];
      const last = rows.slice().sort((a, b) => (a.day < b.day ? 1 : -1))[0]; const shareNow = !!(last && last.share);
      s.minds = rows.map(r => ({ id: r.id, d: r.day, v: (carer || shareNow) ? Number(r.v) : null, at: Date.parse(r.created_at), note: r.note || '', share: !!r.share, vpath: r.voice_path || null, vsec: r.voice_sec || 0, photo: r.photo_path || null }));
      /* 2026-11-17: '보여 주기' 기본 켜짐을 이미 쓰던 폰에 한 번 적용(mindShareFlip, index boot). 최근 기록이 꺼져 있으면
         스위치를 켠 것과 같게 그 기록만 켠다(예전 기록의 한 마디는 그대로 가려 둠). 성공하면 다시는 안 건드림 */
      if (carer && last && s.mindShareFlip && !last.share) {
        s.mindShare = true;
        setMindShare(last.id, true).then(ok => { if (ok) { s.mindShareFlip = false; try { window.Store && window.Store.save(); } catch (_) {} } });
      } else if (carer) { if (last) s.mindShare = shareNow; if (last) s.mindShareFlip = false; } else s.mindShare = shareNow; }
    // 간병일지(v3 diary {d, by, text, at}): care_notes 한 사람 하루 한 편. 쓰는 중(diaryEdit)에는 덮어쓰지 않는다
    if (!s.diaryEdit) s.diary = (snap.notes || []).map(r => ({ id: r.id, d: r.day, by: nameOf(r.member_id) || '가족', text: r.body || '', at: Date.parse(r.updated_at || r.created_at), mine: r.member_id === s.memberId, vpath: r.voice_path || null, vsec: r.voice_sec || 0 }));
    // 엄마(주 간병인) 화면 글자 크기 — 가족방 공유(rooms.big, 0025). 가족 자기 글자 크기(kidBig)는 이 폰에만
    s.big = !!snap.room.big;
    // 돌봄 카드: 서버 행이 있으면 그걸로. 고치는 중(cardEdit)에는 덮어쓰지 않는다 (입력 중인 내용이 날아가지 않게)
    if (snap.card && !s.cardEdit) s.card = cardIn(snap.card, nameOf(snap.card.updated_by));
    // 돌보시는 분 프로필(0039). 고치는 중이면 덮지 않아요
    if (!s.ptProfEdit) { const p = snap.profile || {}; s.ptInfo = { birth: p.birth || '', sex: p.sex || '', blood: p.blood || '', hw: p.hw || '', grade: p.grade || '', dx: p.dx || '', allergy: p.allergy || '', hosp: p.hosp || '', ins: p.ins || '', note: p.note || '', photo: p.photo_path || '', consent: !!p.consent_at, by: nameOf(p.updated_by) || '', at: p.updated_at ? Date.parse(p.updated_at) : 0 }; }
    // 오늘 기분 + 보낸 소식 (moods ∪ sos)
    const news = [];
    snap.moods.forEach(m => news.push({ k: KIND_IN[m.kind] || 'ok', at: Date.parse(m.sent_at), text: `“${MSG[KIND_IN[m.kind] || 'ok'].label}”를 보냈어요` }));
    snap.sos.forEach(x => news.push({ k: 'help', at: Date.parse(x.started_at), text: `“${MSG.help.label}”를 보냈어요` }));
    news.sort((a, b) => b.at - a.at);
    s.news = news.slice(0, 30).map(n => Object.assign(n, { when: ago(n.at) }));
    const todayMood = snap.moods.find(m => m.sent_at.slice(0, 10) === today || new Date(m.sent_at).toLocaleDateString('sv', { timeZone: 'Asia/Seoul' }) === today);
    const openSos = snap.sos.find(x => !x.ended_at);
    if (openSos) {
      // 열린 도와주세요가 서버에 있으면 그게 기준. 화면 전용 플래그(shown·ackShown)는 같은 id면 이어 받는다
      s.pick = 'help'; s.pickAt = Date.parse(openSos.started_at);
      s.sosAck = !!openSos.acked_by; s.sosAckBy = nameOf(openSos.acked_by);
      if (s.sosHidden === openSos.id) s.sos = null;           // 엄마가 '닫기'로 숨긴 SOS는 다시 띄우지 않는다
      else s.sos = Object.assign(s.sos && s.sos.id === openSos.id ? s.sos : { step: 0 },
        { id: openSos.id, at: Date.parse(openSos.started_at), noResponse: !!openSos.no_response, sending: false, failed: false });
    }
    else if (s.sos && (s.sos.sending || s.sos.failed)) { /* 보내는 중이거나 실패한 로컬 SOS는 서버에 아직 없으니 그대로 둔다 */ }
    else if (todayMood) { s.pick = KIND_IN[todayMood.kind]; s.pickAt = Date.parse(todayMood.sent_at); s.sos = null; s.sosAck = false; s.sosAckBy = null; }
    else { s.pick = null; s.pickAt = null; s.sos = null; s.sosAck = false; s.sosAckBy = null; }
  }

  async function loadSnapshot() {
    const s = S(); if (!sb() || !s.room) return false;
    const room = s.room; const u = await uid();
    const since = new Date(Date.now() - 7 * 864e5).toISOString();
    const sinceSlots = new Date(Date.now() - 8 * 864e5).toISOString(); // 당번 날짜는 만든 날 + 최대 6일
    const sinceCal = isoDay(-62);                                       // 달력(2-2): 끝난 일정도 두 달 전까지는 보여 준다
    const [r, m, t, d, mo, so, sl, te, cc, ch, rr, mi, cn, tr, pp] = await Promise.all([
      sb().from('rooms').select('*').eq('id', room).maybeSingle(),
      sb().rpc('room_members'),   // 역할에 따라 전화번호를 가린 구성원 목록 (0018)
      sb().from('tasks').select('*').eq('room_id', room).eq('ended', false).order('created_at'),
      sb().from('task_done').select('task_id').eq('room_id', room).eq('done_date', isoDay(0)),
      sb().from('moods').select('id, kind, sent_at, member_id').eq('room_id', room).gte('sent_at', since).order('sent_at', { ascending: false }).limit(30),
      sb().from('sos').select('id, started_at, acked_by, acked_at, no_response, ended_at').eq('room_id', room).gte('started_at', since).order('started_at', { ascending: false }).limit(10),
      sb().from('slots').select('id, dow, part, label, assignee, done_day, task_id, created_at').eq('room_id', room).gte('created_at', sinceSlots).order('created_at'),
      // 날짜 있는 할 일은 cron(2-3)이 ended 로 표시한 뒤에도 달력에 남아야 한다 → 끝난 것도 날짜 기준으로 따로 읽는다
      sb().from('tasks').select('*').eq('room_id', room).eq('ended', true).not('date', 'is', null).gte('date', sinceCal).order('created_at'),
      sb().from('care_card').select('*').eq('room_id', room).maybeSingle(),
      sb().from('cheers').select('id, from_member, body, read_at, created_at, voice_path, voice_sec').eq('room_id', room).order('created_at', { ascending: false }).limit(30),
      sb().from('rest_requests').select('*').eq('room_id', room).gte('date', isoDay(0)).order('created_at', { ascending: false }).limit(1).maybeSingle(),
      sb().from('minds_shared').select('id, member_id, day, v, note, share, created_at, voice_path, voice_sec, photo_path').eq('room_id', room).gte('day', isoDay(-6)).order('day'),   // 마음 날씨(R2)
      sb().from('care_notes').select('id, member_id, body, day, created_at, updated_at, voice_path, voice_sec').eq('room_id', room).gte('day', isoDay(-60)).order('day').limit(200),   // 간병일지(0024·0025, 최근 60일)
      sb().from('task_reads').select('task_id, member_id').eq('room_id', room),   // 부탁 읽음(0037, 포스터 시안)
      sb().from('patient_profiles').select('*').eq('room_id', room).maybeSingle(),   // 돌보시는 분 프로필(0039)
    ]);
    const err = [r, m, t, d, mo, so, sl, te, cc, ch, rr, mi, cn, tr, pp].find(x => x.error);
    if (err) { warn('snapshot', err.error); return false; }
    if (!r.data) return false;
    apply({ uid: u, room: r.data, members: m.data, tasks: t.data.concat(te.data || []), done: d.data, moods: mo.data, sos: so.data, slots: sl.data, card: cc.data, cheers: ch.data, rest: rr.data, minds: mi.data, notes: cn.data, reads: tr.data, profile: pp.data });
    return true;
  }

  /* 다시 로드 + 화면. 실시간 이벤트가 몰려도 300ms에 한 번 */
  function reload() {
    clearTimeout(reloadT);
    reloadT = setTimeout(async () => {
      if (loading) { reload(); return; }
      loading = true;
      try { if (await loadSnapshot()) { persist(); render(); } } finally { loading = false; }
    }, 300);
  }

  async function subscribe() {
    const s = S(); if (!sb() || !s.room || channel) return;
    /* Realtime은 RLS를 세션 토큰으로 검사한다. supabase-js가 자동으로 넣어 주지 않는 경우가 있어 직접 넣는다 */
    try { const { data: { session } } = await sb().auth.getSession(); if (session) await sb().realtime.setAuth(session.access_token); } catch (e) { warn('realtime auth', e); }
    /* 테이블마다 채널 하나. 한 채널에 postgres_changes 바인딩을 여러 개 묶으면 이벤트가 전혀 오지 않는다(2026-11-03 확인) */
    channel = ['tasks', 'task_reads', 'task_done', 'moods', 'sos', 'members', 'rooms', 'slots', 'care_card', 'cheers', 'rest_requests', 'minds', 'care_notes', 'patient_profiles'].map(table =>
      sb().channel('room:' + s.room + ':' + table)
        .on('postgres_changes', { event: '*', schema: 'public', table, filter: (table === 'rooms' ? 'id' : 'room_id') + '=eq.' + s.room }, () => reload())
        .subscribe(status => { if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') warn('realtime ' + table, status); }));
  }
  function stop() { if (channel) { channel.forEach(c => { try { sb().removeChannel(c); } catch (_) {} }); channel = null; } }

  /* 앱 시작: 세션 → 내 구성원 행 → 스냅샷 → 구독. 돌려주는 값: 'member' | 'none' | 'offline' */
  async function start() {
    const s = S(); if (!sb()) return 'offline';
    const u = await uid(); if (!u) return 'offline';
    const m = await myMember();
    if (!m) return 'none';
    if (m.expires_at && new Date(m.expires_at) < new Date()) return 'expired';   // 일일 도우미 기간 끝
    s.room = m.room_id; s.memberId = m.id;
    if (!(await loadSnapshot())) return 'offline';
    subscribe();
    /* 마지막으로 앱을 연 시각(기존 칸 last_seen_at, 자기 행만 update 가능). 운영자가 "이 폰이 새 코드로 다시 열렸나"를 볼 수 있게 (2026-11-10) */
    sb().from('members').update({ last_seen_at: new Date().toISOString() }).eq('id', m.id).then(({ error }) => { if (error) warn('last_seen_at', error); });
    return 'member';
  }

  /* ───────── 쓰기 ───────── */
  async function sendMood(kind) {          // 'ok' | 'tired'
    const s = S(); if (!sb() || !s.room || !s.memberId) return false;
    const { error } = await sb().from('moods').insert({ room_id: s.room, member_id: s.memberId, kind: KIND_OUT[kind] || 'ok' });
    if (error) { warn('mood', error); return false; }
    return true;
  }

  async function addTask(t) {              // 프로토타입 task 객체 → 서버 행. 성공하면 t.id 채움
    const s = S(); if (!sb() || !s.room) return false;
    const row = Object.assign({ room_id: s.room, label: t.l, time_desc: t.s || null, date: t.date || null,
      alarm_at: t.alarm || null, self: !!t.self, created_by: s.memberId || null,
      ask_status: t.ask === 'open' ? 'asked' : 'none' }, repOut(t));
    const { data, error } = await sb().from('tasks').insert(row).select('id').single();
    if (error) { warn('task add', error); return false; }
    t.id = data.id; return true;
  }

  async function deleteTask(id) {
    if (!sb() || !id) return false;
    const { error } = await sb().from('tasks').delete().eq('id', id);
    if (error) { warn('task del', error); return false; }
    return true;
  }

  async function setDone(id, done) {
    const s = S(); if (!sb() || !id) return false;
    const q = done
      ? sb().from('task_done').upsert({ room_id: s.room, task_id: id, done_date: isoDay(0), done_by: s.memberId || null }, { onConflict: 'task_id,done_date' })
      : sb().from('task_done').delete().eq('task_id', id).eq('done_date', isoDay(0));
    const { error } = await q;
    if (error) { warn('done', error); return false; }
    return true;
  }

  async function askTask(id) {
    if (!sb() || !id) return false;
    const { error } = await sb().from('tasks').update({ ask_status: 'asked', ask_by: null }).eq('id', id);
    if (error) { warn('ask', error); return false; }
    return true;
  }

  /* 부탁 취소 (포스터 시안, 2026-11-20): 맡은 가족이 있어도 되돌려요. 읽음은 서버 트리거가 비워요 */
  async function unaskTask(id) {
    if (!sb() || !id) return false;
    const { error } = await sb().from('tasks').update({ ask_status: 'none', ask_by: null }).eq('id', id);
    if (error) { warn('unask', error); return false; }
    return true;
  }

  /* 부탁 읽음: 가족이 오늘 화면에서 부탁을 보면 한 번 남겨요. 이미 있으면 그대로 (0037) */
  async function readAsk(id) {
    const s = S(); if (!sb() || !id || !s.memberId || !s.room) return false;
    const { error } = await sb().from('task_reads').upsert({ room_id: s.room, task_id: id, member_id: s.memberId }, { onConflict: 'task_id,member_id', ignoreDuplicates: true });
    if (error) { warn('read ask', error); return false; }
    return true;
  }

  /* 맡기: 아직 아무도 안 맡았을 때만 (두 사람이 동시에 눌러도 한 명만) */
  async function takeTask(id) {
    const s = S(); if (!sb() || !id || !s.memberId) return false;
    const { data, error } = await sb().from('tasks').update({ ask_status: 'taken', ask_by: s.memberId }).eq('id', id).eq('ask_status', 'asked').select('id');
    if (error) { warn('take', error); return false; }
    return (data || []).length > 0;
  }

  /* ───────── 이번 주 당번 (2-1) ───────── */
  async function addSlot(sl) {              // 프로토타입 slot 객체 → 서버 행. 성공하면 sl.id 채움
    const s = S(); if (!sb() || !s.room) return false;
    const dow = WEEK.indexOf(sl.d); if (dow < 0) return false;
    const { data, error } = await sb().from('slots').insert({ room_id: s.room, dow, part: sl.t || '시간 미정', label: sl.w,
      assignee: sl.mine ? s.memberId : null }).select('id').single();
    if (error) { warn('slot add', error); return false; }
    sl.id = data.id; return true;
  }
  /* 맡기: 담당자가 비어 있을 때만 (claim_slot — 두 사람이 동시에 눌러도 한 명만) */
  async function takeSlot(id) {
    const s = S(); if (!sb() || !id || !s.memberId) return false;
    const { data, error } = await sb().rpc('claim_slot', { p_slot: id, p_member: s.memberId });
    if (error) { warn('slot take', error); return false; }
    return data === true;
  }
  async function doneSlot(id) {             // 다녀왔어요 → done_day = 오늘(KST). 주 간병인 푸시는 DB 트리거가 보낸다
    if (!sb() || !id) return false;
    const { error } = await sb().from('slots').update({ done_day: isoDay(0) }).eq('id', id);
    if (error) { warn('slot done', error); return false; }
    return true;
  }

  /* ───────── 돌봄 카드 (2-4) ───────── */
  async function saveCard(card) {            // S.card 전체를 가족방 한 행으로 (room당 1행, upsert). card 를 주면 그 값으로(처방전 되돌리기: 기다리는 사이 실시간이 S.card 를 바꿔도 찍어 둔 값을 씀)
    const s = S(); if (!sb() || !s.room) return false;
    const row = Object.assign({ room_id: s.room, updated_by: s.memberId || null, updated_at: new Date().toISOString() }, cardOut(card || s.card));
    const { error } = await sb().from('care_card').upsert(row, { onConflict: 'room_id' });
    if (error) { warn('card save', error); return false; }
    return true;
  }
  /* 공유 링크 발급(Edge card-share). days: '1'|'3'|'7'. 돌려주는 값: { code, expires_at, link } 또는 { error } */
  async function cardShareIssue(days) {
    if (!sb()) return { error: '서버에 연결되지 않았어요' };
    if (!(await uid())) return { error: NO_LOGIN };   // 초기화 뒤 로그아웃 상태여도 먼저 다시 로그인 (2026-11-17)
    const { data, error } = await invoke('card-share', { action: 'issue', days: +days || 3 });
    if (error) { const m = await fnError(error); warn('card share', m); return { error: m }; }
    return data;
  }
  /* 링크를 받은 사람이 ?card=코드 로 열 때. 로그인·가족방 없이 그 카드만 읽는다. { card, pt, me, mePhone, expires_at } 또는 { error } */
  async function cardRead(code) {
    if (!sb()) return { error: '서버에 연결되지 않았어요' };
    const { data, error } = await invoke('card-share', { action: 'read', code });
    if (error) { const m = await fnError(error); warn('card read', m); return { error: m }; }
    return Object.assign(data, { card: cardIn(data.card || {}, data.editor) });
  }

  /* ───────── 안부 (2-5) ───────── */
  async function sendCheer(text, voice) {   // 가족 → 주 간병인. 푸시는 DB 트리거(cheers.insert)가 보낸다. voice: { path, sec } (0034)
    const s = S(); if (!sb() || !s.room || !s.memberId) return false;
    const body = String(text || '').trim().slice(0, 500); if (!body && !voice) return false;
    const { error } = await sb().from('cheers').insert({ room_id: s.room, from_member: s.memberId, body: body || null, voice_path: voice ? voice.path : null, voice_sec: voice ? voice.sec : null });
    if (error) { warn('cheer send', error); return false; }
    return true;
  }
  async function saveMind(rec, share) {       // 주 간병인의 오늘 마음 날씨(0~1)·한 마디·보여 주기. 하루 한 행(room_id, day) upsert. 푸시는 트리거 minds_push 가 보낸다
    const s = S(); if (!sb() || !s.room || !rec || rec.v == null) return false;
    const { error } = await sb().from('minds').upsert({ room_id: s.room, member_id: s.memberId, day: rec.d, v: rec.v, note: rec.note || null, share: !!share, voice_path: rec.vpath || null, voice_sec: rec.vpath ? (rec.vsec || null) : null, photo_path: rec.photo || null }, { onConflict: 'room_id,day' });   // 사진 0038: 늘 같이 보내요(빠뜨리면 비워짐)
    if (error) { warn('saveMind', error); return false; }
    return true;
  }
  /* ───────── 처방전·소견서 찍기: 동의 기록·읽기 통계 (0041) ───────── */
  async function rxConsentHas(version) {    // 이 사람이 이 문구 버전에 두 동의(개인정보·건강정보)를 모두 했나
    const s = S(); if (!sb() || !s.room || !s.memberId) return false;
    const { data, error } = await sb().from('consents').select('kind').eq('member_id', s.memberId).eq('version', version);
    if (error) { warn('rxConsentHas', error); return false; }
    const k = new Set((data || []).map(r => r.kind)); return k.has('rx_privacy') && k.has('rx_health');
  }
  async function rxConsentSave(version) {   // 동의하고 시작하기 → 두 줄. 이미 있으면 그대로(고치기 권한 없음)
    const s = S(); if (!sb() || !s.room || !s.memberId) return false;
    const rows = ['rx_privacy', 'rx_health'].map(kind => ({ room_id: s.room, member_id: s.memberId, kind, version }));
    const { error } = await sb().from('consents').upsert(rows, { onConflict: 'room_id,member_id,kind,version', ignoreDuplicates: true });
    if (error) { warn('rxConsentSave', error); return false; }
    return true;
  }
  /* ───────── 처방전 AI 읽기 (0042, rx-read). 허용한 가족방이 아니거나 꺼져 있으면 null → 화면은 예전 그대로 ───────── */
  async function rxAiStatus() {             // { agreed, version } 또는 null
    const s = S(); if (!sb() || !s.room || !s.memberId) return null;
    try { await uid(); const { data, error } = await invoke('rx-read', { action: 'status' }); return !error && data && data.ok ? { agreed: !!data.agreed, version: String(data.version || '') } : null; }
    catch (e) { return null; }
  }
  async function rxAiConsent(version, agreed) {   // 동의·끄기 모두 한 줄 덧붙이기(마지막 줄이 지금 상태, 시각은 서버)
    const s = S(); if (!sb() || !s.room || !s.memberId) return false;
    try {
      const { error } = await timed(sb().from('ai_consents').insert({ room_id: s.room, member_id: s.memberId, version, agreed: !!agreed }));
      if (error) { warn('rxAiConsent', error); return false; } return true;
    } catch (e) { warn('rxAiConsent', e); return false; }
  }
  async function rxAiRead(image) {          // 약 표 사진(base64) → { ok, rows, more } 또는 { ok:false, why }. 25초까지만 기다려요
    try {
      const { data, error } = await timed(sb().functions.invoke('rx-read', { body: { image } }), 25000);
      return error || !data ? { ok: false, why: 'ai' } : data;
    } catch (e) { return { ok: false, why: e && e.message === 'timeout' ? 'slow' : 'ai' }; }
  }
  async function ocrStat(row) {             // 숫자만(약 이름·글 없음). 앱은 넣기만, 못 읽음. 실패해도 화면엔 영향 없음
    const s = S(); if (!sb() || !s.room) return false;
    const { error } = await sb().from('ocr_stats').insert(Object.assign({ room_id: s.room }, row));
    if (error) { warn('ocrStat', error); return false; }
    return true;
  }
  async function deleteDiary(id) {          // 처방전·소견서 되돌리기: 방금 새로 만든 내 일지 한 편만 (care_notes_delete 본인)
    if (!sb() || !id) return false;
    const { error } = await sb().from('care_notes').delete().eq('id', id);
    if (error) { warn('deleteDiary', error); return false; }
    return true;
  }
  async function saveDiary(rec) {           // 오늘 내 간병일지 한 편: 있으면 고치고 없으면 새로(room·member·day 유니크). 푸시 없음, 실시간만
    const s = S(); if (!sb() || !s.room || !rec) return null;
    const { data, error } = await sb().from('care_notes').upsert({ room_id: s.room, member_id: s.memberId, day: rec.d, body: rec.text || null, voice_path: rec.vpath || null, voice_sec: rec.vpath ? (rec.vsec || null) : null, updated_at: new Date().toISOString() }, { onConflict: 'room_id,member_id,day' }).select('id').single();
    if (error) { warn('saveDiary', error); return null; }
    return data;
  }
  /* ───────── 목소리 녹음 (Storage voices, 0034·ADR-020) ─────────
     경로 <room>/<kind>/<uuid>.<ext>, kind: note(간병일지) | cheer(안부) | mind(마음 날씨). 권한은 Storage 정책이 본다 */
  async function uploadVoice(kind, blob) {
    const s = S(); if (!sb() || !s.room || !blob) return null;
    if (!(await uid())) return null;
    const type = (blob.type || 'audio/webm').split(';')[0];
    const ext = type.includes('mp4') || type.includes('aac') || type.includes('m4a') ? 'm4a' : type.includes('ogg') ? 'ogg' : type.includes('mpeg') ? 'mp3' : 'webm';
    const path = `${s.room}/${kind}/${crypto.randomUUID()}.${ext}`;
    try {
      const { error } = await timed(sb().storage.from('voices').upload(path, blob, { contentType: type, upsert: false }), 30000);
      if (error) { warn('uploadVoice', error); return null; }
      return path;
    } catch (e) { warn('uploadVoice', e); return null; }
  }
  const voiceUrls = {};   // 경로 → { url, until } (서명 주소 1시간, 50분까지 다시 씀)
  async function voiceUrl(path) {
    if (!sb() || !path) return null;
    const c = voiceUrls[path]; if (c && c.until > Date.now()) return c.url;
    try {
      const { data, error } = await timed(sb().storage.from('voices').createSignedUrl(path, 3600));
      if (error || !data) { warn('voiceUrl', error); return null; }
      voiceUrls[path] = { url: data.signedUrl, until: Date.now() + 50 * 60 * 1000 };
      return data.signedUrl;
    } catch (e) { warn('voiceUrl', e); return null; }
  }
  async function removeVoice(path) {        // 다시 녹음해 바꿀 때 옛 파일(올린 본인만)
    if (!sb() || !path) return;
    try { await sb().storage.from('voices').remove([path]); } catch (_) {}
  }
  /* ───────── 마음 날씨 사진 (Storage photos, 0038·photo-design.md) ─────────
     경로 <room>/mind/<uuid>.jpg. 앱이 올리기 전에 긴 쪽 1280px JPEG 로 줄여요(shrinkPhoto). 권한은 Storage 정책이 본다 */
  async function uploadPhoto(blob) {
    const s = S(); if (!sb() || !s.room || !blob) return null;
    if (!(await uid())) return null;
    const path = `${s.room}/mind/${crypto.randomUUID()}.jpg`;
    try {
      const { error } = await timed(sb().storage.from('photos').upload(path, blob, { contentType: 'image/jpeg', upsert: false }), 30000);
      if (error) { warn('uploadPhoto', error); return null; }
      return path;
    } catch (e) { warn('uploadPhoto', e); return null; }
  }
  const photoUrls = {};   // 경로 → { url, until } (서명 주소 1시간, 50분까지 다시 씀)
  function photoUrlNow(path) { const c = photoUrls[path]; return c && c.until > Date.now() ? c.url : null; }
  async function photoUrl(path) {
    if (!sb() || !path) return null;
    const c = photoUrlNow(path); if (c) return c;
    try {
      const { data, error } = await timed(sb().storage.from('photos').createSignedUrl(path, 3600));
      if (error || !data) { warn('photoUrl', error); return null; }
      photoUrls[path] = { url: data.signedUrl, until: Date.now() + 50 * 60 * 1000 };
      return data.signedUrl;
    } catch (e) { warn('photoUrl', e); return null; }
  }
  async function removePhoto(path) {        // 사진을 바꿀 때 옛 파일(올린 본인만)
    if (!sb() || !path) return;
    try { await sb().storage.from('photos').remove([path]); } catch (_) {}
  }
  /* ───────── 돌보시는 분 프로필 (patient_profiles·photos/<room>/profile, 0039) ───────── */
  async function saveProfile(P, consent) {   // P: 화면 값, consent: 건강 칸 동의를 지금 했으면 true. 서버 응답 뒤에만 성공
    const s = S(); if (!sb() || !s.room) return false;
    const v = k => { const x = String(P[k] || '').trim(); return x || null; };
    const row = { room_id: s.room, birth: v('birth'), sex: v('sex'), blood: v('blood'), hw: v('hw'), grade: v('grade'), dx: v('dx'), allergy: v('allergy'), hosp: v('hosp'), ins: v('ins'), note: v('note'),
      photo_path: P.photo || null, updated_at: new Date().toISOString(), updated_by: s.memberId || null };
    if (consent) { row.consent_at = new Date().toISOString(); row.consent_by = s.memberId || null; }
    /* upsert 는 '넣기' 쪽에서 건강 칸 동의 검사(0039)를 먼저 해서, 이미 동의한 프로필도 막혀요 → 있으면 고치고 없으면 넣기 */
    const up = await sb().from('patient_profiles').update(row).eq('room_id', s.room).select('room_id');
    if (up.error) { warn('saveProfile', up.error); return false; }
    if (up.data && up.data.length) return true;
    const { error } = await sb().from('patient_profiles').insert(row);
    if (error) { warn('saveProfile', error); return false; }
    return true;
  }
  async function uploadProfilePhoto(blob) {
    const s = S(); if (!sb() || !s.room || !blob) return null;
    if (!(await uid())) return null;
    const path = `${s.room}/profile/${crypto.randomUUID()}.jpg`;
    try {
      const { error } = await timed(sb().storage.from('photos').upload(path, blob, { contentType: 'image/jpeg', upsert: false }), 30000);
      if (error) { warn('uploadProfilePhoto', error); return null; }
      return path;
    } catch (e) { warn('uploadProfilePhoto', e); return null; }
  }
  async function setMindShare(id, on) {     // 오늘 기록이 없을 때 '보여 주기' 스위치 → 가장 최근 내 기록의 share (본인 행만, minds_update)
    const s = S(); if (!sb() || !s.room || !id) return false;
    const { error } = await sb().from('minds').update({ share: !!on }).eq('id', id);
    if (error) { warn('setMindShare', error); return false; }
    return true;
  }
  async function setBig(on) {               // 엄마 화면 글자 크기(주 간병인·가족, rooms_update)
    const s = S(); if (!sb() || !s.room) return false;
    const { error } = await sb().from('rooms').update({ big: !!on }).eq('id', s.room);
    if (error) { warn('setBig', error); return false; }
    return true;
  }
  async function mindTell() {               // 가족에게 요즘 마음 말하기(주 간병인, 하루 한 번 푸시)
    const s = S(); if (!sb() || !s.room) return false;
    const { data, error } = await sb().rpc('mind_tell', { p_room: s.room });
    if (error) { warn('mindTell', error); return false; }
    return data === true;
  }
  async function markCheersRead() {         // 주 간병인이 가족 탭을 열면 안 읽은 안부를 읽음으로
    const s = S(); if (!sb() || !s.room) return false;
    const { error } = await sb().from('cheers').update({ read_at: new Date().toISOString() }).eq('room_id', s.room).is('read_at', null);
    if (error) { warn('cheer read', error); return false; }
    return true;
  }

  /* ───────── 쉼 (2-6) ─────────
     한 번에 신청 한 건. 4단계 완료자는 steps_done 에 member_id 로, 맡은 사람은 assignee. 푸시는 DB 트리거(단계 완료·확정)가 보낸다 */
  async function restCreate(q, self) {       // 프로토타입 restReq → 행. 성공하면 q.id 채움
    const s = S(); if (!sb() || !s.room || !q) return false;
    const date = q.iso || isoOf(new Date(q.ts));
    const { data, error } = await sb().from('rest_requests').insert({ room_id: s.room, date, kind: q.kind === 1 ? 'home' : 'facility', assignee: self ? s.memberId : null }).select('id').single();
    if (error) { warn('rest create', error); return false; }
    q.id = data.id; if (self) q.byId = s.memberId; return true;
  }
  async function restAssign(id) {            // 아직 맡은 사람이 없을 때만 내가 맡는다
    const s = S(); if (!sb() || !id || !s.memberId) return false;
    const { data, error } = await sb().from('rest_requests').update({ assignee: s.memberId }).eq('id', id).is('assignee', null).select('id');
    if (error) { warn('rest assign', error); return false; }
    return (data || []).length > 0;
  }
  /* 단계 완료(member)·되돌리기(null): 칸 하나만 원자적으로 (rest_set_step). 배열 전체를 보내면 요청이 겹칠 때 옛 배열이 이긴다 */
  async function restStep(id, step, member, extra) {
    if (!sb() || !id) return false;
    const { error } = await sb().rpc('rest_set_step', { p_id: id, p_step: step, p_member: member || null, p_assignee: (extra && extra.assignee) || null, p_org: (extra && extra.org_memo) || null });
    if (error) { warn('rest step', error); return false; }
    return true;
  }
  async function restOrg(id, memo) {
    if (!sb() || !id) return false;
    const { error } = await sb().from('rest_requests').update({ org_memo: memo || null }).eq('id', id);
    if (error) { warn('rest org', error); return false; }
    return true;
  }
  async function restDelete(id) {            // 직접 신청을 그만둘 때 (프로토타입 '신청 그만두기')
    if (!sb() || !id) return false;
    const { error } = await sb().from('rest_requests').delete().eq('id', id);
    if (error) { warn('rest delete', error); return false; }
    return true;
  }

  /* ───────── 도와주세요 (1-4) ─────────
     화면은 서버와 무관하게 먼저 뜨고(전화 버튼 포함), 서버가 받았다고 답한 뒤에만 '알렸어요'가 된다.
     3분 무응답은 서버 cron(sos-no-response)이 no_response 로 표시 → 실시간으로 내려온다 */
  async function sosStart() {
    const s = S(); if (!sb() || !s.room || !s.memberId) return null;
    const { data, error } = await sb().from('sos').insert({ room_id: s.room, started_by: s.memberId }).select('id').single();
    if (error) { warn('sos start', error); return null; }
    return data.id;
  }

  /* 가족의 '확인했어요': 아직 아무도 확인 안 했을 때만 (먼저 누른 한 명만 기록) */
  async function sosAck(id) {
    const s = S(); if (!sb() || !id || !s.memberId) return false;
    const { data, error } = await sb().from('sos').update({ acked_by: s.memberId, acked_at: new Date().toISOString() }).eq('id', id).is('acked_by', null).select('id');
    if (error) { warn('sos ack', error); return false; }
    return (data || []).length > 0;
  }

  /* 엄마의 '괜찮아졌어요' */
  async function sosEnd(id) {
    if (!sb() || !id) return false;
    const { error } = await sb().from('sos').update({ ended_at: new Date().toISOString() }).eq('id', id);
    if (error) { warn('sos end', error); return false; }
    return true;
  }

  /* ───────── 가족 연락처 (1-4 보완, 주 간병인만 — 서버 함수가 역할을 검사) ───────── */
  const memberIdByName = name => members.find(m => m.name === name)?.id || null;

  async function setMemberPhone(name, phone) {
    const id = memberIdByName(name); if (!sb() || !id) return false;
    const { error } = await sb().rpc('set_member_phone', { p_member: id, p_phone: phone || '' });
    if (error) { warn('set phone', error); return false; }
    return true;
  }
  async function setSosFirst(name) {
    const id = memberIdByName(name); if (!sb() || !id) return false;
    const { error } = await sb().rpc('set_sos_first', { p_member: id });
    if (error) { warn('sos first', error); return false; }
    return true;
  }
  async function setNoNewsAt(hhmm) {        // 무소식 1단계 시각 (주 간병인만, 서버 함수가 06:00~13:00 검사)
    if (!sb() || !hhmm) return false;
    const { error } = await sb().rpc('set_no_news_at', { p_time: hhmm });
    if (error) { warn('no news at', error); return false; }
    return true;
  }
  async function addAppLessMember(name, rel, phone) {
    if (!sb()) return false;
    const { error } = await sb().rpc('add_app_less_member', { p_name: name, p_rel: rel || '', p_phone: phone || '' });
    if (error) { warn('add app-less', error); return false; }
    return true;
  }

  /* ───────── 방 관리 (역할 5개, 0018 — 관리자: 주 간병인·주 관리자) ───────── */
  async function setMemberRole(name, role, until) {   // admin | family | helper | daily(until 필요)
    const id = memberIdByName(name); if (!sb() || !id) return { error: '구성원을 찾지 못했어요' };
    const { error } = await sb().rpc('set_member_role', { p_member: id, p_role: role, p_until: until || null });
    if (error) { warn('set role', error); return { error: error.message }; }
    return { ok: true };
  }
  async function transferPrimary(name) {            // 대상이 주 간병인이 되고 이전 주 간병인은 가족이 된다
    const id = memberIdByName(name); if (!sb() || !id) return { error: '구성원을 찾지 못했어요' };
    const { error } = await sb().rpc('transfer_primary', { p_member: id });
    if (error) { warn('transfer primary', error); return { error: error.message }; }
    return { ok: true };
  }
  async function removeMember(name) {
    const id = memberIdByName(name); if (!sb() || !id) return { error: '구성원을 찾지 못했어요' };
    const { error } = await sb().rpc('remove_member', { p_member: id });
    if (error) { warn('remove member', error); return { error: error.message }; }
    return { ok: true };
  }

  /* ───────── 캘린더 구독 주소 (밀어내기, Edge calendar-feed) ─────────
     status: { url, webcal, created_at, last_fetched_at, fetch_count } 또는 { url: null } / issue: 새 주소(있던 주소는 끊김) / revoke: 끄기 */
  async function calFeed(action) {
    if (!sb()) return { error: '서버에 연결되지 않았어요' };
    if (!(await uid())) return { error: NO_LOGIN };   // 초기화 뒤 로그아웃 상태여도 먼저 다시 로그인 (2026-11-17)
    const { data, error } = await invoke('calendar-feed', { action });
    if (error) { const m = await fnError(error); warn('calendar-feed ' + action, m); return { error: m }; }
    return data;
  }

  /* ───────── 푸시 구독 (1-5) ───────── */
  /* 알림 끄기: 이 구성원의 구독 행을 지운다(사람 하나에 폰 하나라 member_id 기준). 발송은 행이 없으면 자연히 건너뛴다 */
  async function removePushSubscriptions() {
    const s = S(); if (!sb() || !s.memberId) return false;
    const { error } = await sb().from('push_subscriptions').delete().eq('member_id', s.memberId);
    if (error) { warn('push subscriptions delete', error); return false; }
    return true;
  }

  /* 브라우저 PushSubscription → push_subscriptions (endpoint 로 upsert). 같은 폰이 다시 구독하면 갱신 */
  async function savePushSubscription(sub) {
    const s = S(); if (!sb() || !s.room || !s.memberId || !sub) return false;
    const j = sub.toJSON ? sub.toJSON() : sub;
    const { error } = await sb().from('push_subscriptions').upsert({
      room_id: s.room, member_id: s.memberId, endpoint: j.endpoint, p256dh: j.keys?.p256dh, auth: j.keys?.auth,
      user_agent: navigator.userAgent.slice(0, 200), dead_at: null,
    }, { onConflict: 'endpoint' });
    if (error) { warn('push subscription', error); return false; }
    /* 예전 주소로 남은 행 정리 (2026-12-20). 실패해도 알림은 오고, 죽은 주소는 발송 때 걸러진다 */
    sb().from('push_subscriptions').delete().eq('member_id', s.memberId).neq('endpoint', j.endpoint).then(r => { if (r.error) warn('push old rows', r.error); });
    return true;
  }

  /* ───────── 초대 (Edge Function) ───────── */
  // Edge Function 오류 본문에서 사람이 읽을 메시지를 꺼낸다
  async function fnError(error) {
    try { const j = await error?.context?.json(); if (j?.error) return j.error; } catch (_) {}
    return error?.message || '알 수 없는 오류';
  }

  /* 초대 코드 발급. role: 'family' | 'helper'. 돌려주는 값: { code, link, expires_at } 또는 { error } */
  async function issueInvite(role, days) {        // role: family | helper | daily(days 1·3·7)
    if (!sb()) return { error: '서버에 연결되지 않았어요' };
    if (!(await uid())) return { error: NO_LOGIN };   // 초기화 뒤 로그아웃 상태여도 먼저 다시 로그인 (2026-11-17)
    const { data, error } = await invoke('invite-issue', { role, days });
    if (error) { const m = await fnError(error); warn('invite-issue', m); return { error: m }; }
    return data;
  }

  /* 초대 코드로 가족방 들어가기. 성공 시 S.room/S.memberId/S.role 을 채운다. 돌려주는 값: { ok, role } 또는 { ok:false, error } */
  /* move: 이 폰이 다른 가족방 구성원일 때 옮기겠다는 뜻. 없으면 서버가 { askMove, current } 로 되묻는다 (2026-11-10) */
  async function acceptInvite({ code, name, rel, phone, consent, move }) {
    const s = S(); if (!sb()) return { ok: false, error: '서버에 연결되지 않았어요' };
    if (!(await uid())) return { ok: false, error: NO_LOGIN };   // 초기화 뒤 로그아웃 상태여도 먼저 다시 로그인 (2026-11-17)
    const { data, error } = await invoke('invite-accept', { code, name, rel, phone, consent: !!consent, move: !!move });
    if (error) { const m = await fnError(error); warn('invite-accept', m); return { ok: false, error: m }; }
    if (data.ask_move) return { ok: false, askMove: true, current: data.current || {} };
    if (data.moved) stop();                               // 예전 방 구독이 남아 있으면 끊는다
    s.room = data.room_id; s.memberId = data.member_id;
    clearPendingJoin();
    return { ok: true, role: data.role, name: data.name || name, renamed: !!data.renamed, moved: !!data.moved };
  }

  /* ───────── 엄마 폰 다시 연결 (Edge Function relink) ───────── */
  /* 가족 화면에서 6자리 발급. 돌려주는 값: { code, expires_at } 또는 { error } */
  async function relinkIssue() {
    if (!sb()) return { error: '서버에 연결되지 않았어요' };
    if (!(await uid())) return { error: NO_LOGIN };   // 초기화 뒤 로그아웃 상태여도 먼저 다시 로그인 (2026-11-17)
    const { data, error } = await invoke('relink', { action: 'issue' });
    if (error) { const m = await fnError(error); warn('relink issue', m); return { error: m }; }
    return data;
  }
  /* 이 6자리가 초대 코드인지 재연결 숫자인지. { kind:'relink'|'invite'|'none', usable?, role? } */
  /* 2026-11-10: 실패는 'error'로 돌려준다. 전에는 전부 'none'이라 폰이 "없는 숫자예요"라고 잘못 안내했다 */
  async function relinkPeek(code) {
    if (!sb()) return { kind: 'error', reason: 'nolib' };
    const { data, error } = await invoke('relink', { action: 'peek', code });
    if (error) { const m = await fnError(error); warn('relink peek', m); return { kind: 'error', reason: m }; }
    return data || { kind: 'error', reason: 'empty' };
  }
  /* 새 폰에서 코드 확인 → 이 계정이 그 가족방의 주 간병인이 된다. 성공 시 S.room/S.memberId 채움 */
  async function relinkVerify(code) {
    const s = S(); if (!sb()) return { ok: false, error: '서버에 연결되지 않았어요' };
    if (!(await uid())) return { ok: false, error: NO_LOGIN };   // 초기화 뒤 로그아웃 상태여도 먼저 다시 로그인 (2026-11-17)
    const { data, error } = await invoke('relink', { action: 'verify', code });
    if (error) { const m = await fnError(error); warn('relink verify', m); return { ok: false, error: m }; }
    s.room = data.room_id; s.memberId = data.member_id;
    return { ok: true, role: data.role || 'primary', name: data.name || '' };   /* 2026-11-17: 가족 자리로 잇는 숫자도 있어요 */
  }

  /* 설치 전에 받은 초대 코드를 잠깐 보관 (안드로이드는 홈 앱이 같은 저장소라 자동으로 이어진다. 아이폰은 사람이 입력) */
  const PJ = 'gyeotae.pendingJoin';
  function setPendingJoin(code, as) { try { localStorage.setItem(PJ, JSON.stringify({ code, as: as || 'family', at: Date.now() })); } catch (_) {} }
  function pendingJoin() { try { const p = JSON.parse(localStorage.getItem(PJ) || 'null'); return p && Date.now() - p.at < 24 * 3600e3 ? p : null; } catch (_) { return null; } }
  function clearPendingJoin() { try { localStorage.removeItem(PJ); } catch (_) {} }

  return { uid, myMember, ensureRoom, syncRoom, detachThisPhone, start, reload, loadSnapshot, subscribe, stop,
    sendMood, addTask, deleteTask, setDone, askTask, unaskTask, readAsk, takeTask, addSlot, takeSlot, doneSlot, saveCard, cardShareIssue, cardRead, sendCheer, markCheersRead, uploadVoice, voiceUrl, removeVoice, uploadPhoto, photoUrl, photoUrlNow, removePhoto, saveProfile, uploadProfilePhoto, deleteDiary, rxConsentHas, rxConsentSave, rxAiStatus, rxAiConsent, rxAiRead, ocrStat, saveMind, setMindShare, saveDiary, setBig, mindTell, restCreate, restAssign, restStep, restOrg, restDelete, members: () => members,
    sosStart, sosAck, sosEnd, savePushSubscription, removePushSubscriptions, setMemberPhone, setSosFirst, setNoNewsAt, addAppLessMember, setMemberRole, transferPrimary, removeMember, calFeed,
    issueInvite, acceptInvite, setPendingJoin, pendingJoin, clearPendingJoin, relinkIssue, relinkVerify, relinkPeek };
})();
