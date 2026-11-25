# photo-design.md — 마음 날씨에 사진 한 장 (2026-11-25 준비 완료, 구현 대기)

> 2026-11-25 사용자 결정(시안 `docs/mind-photo/compare4.png`·`compare5.png`):
> - **주 간병인**: 마음 날씨 '이대로 남기기' → 묻는 단계 없이 **바로 '오늘 한 마디' 창**. '말로 남기기' 옆에 **'사진 보내기'**(한 줄). 창 버튼은 **'이대로 남기기'**(한 마디·사진 없이 눌러도 됨).
> - **그때 안 보냈으면 B**: 쉼 탭 한 마디 아래 **"오늘은 사진을 남기지 않으셨어요"** + '다시 고르기' 옆 카메라. 고르면 같은 자리(한 마디 바로 아래)에 "사진 1장 · 아직 안 보냈어요" + 큰 버튼 '사진 보내기'.
> - **가족**: ② 엄마 마음 탭 맨 위 큰 카드 · ③ 오늘 탭 엄마 마음 칸이 사진 · ④ 알림 · ⑤ 크게 보기(전화 / 안부 보내기).
> 상태(2026-11-25): **구현·배포 완료** — DB 0038, send-push(minds.photo·안드로이드 큰 사진)·voice-cleanup(사진 90일) 배포, db.js(uploadPhoto·photoUrl·photoUrlNow·removePhoto, saveMind·불러오기 photo_path), index.html 맨 끝 "마음 날씨 사진" 블록(한 마디 창·쉼 탭 B·가족 큰 카드·오늘 칸·크게 보기) + mind-save→note·mind-note-save 사진 같이·render 겹 화면·backStep, sw v64(image), privacy.html 3곳, admin KIND. 사용자 "이어서 할 것까지 진행"으로 §0 3·4·5 승인. 남은 것: 실기기(§6-7).

## 0. 구현 전에 사용자 확인 (CLAUDE.md '먼저 물어볼 것')
| # | 무엇 | 왜 확인 | 제안 |
|---|---|---|---|
| 1 | **Storage 버킷 `photos` 추가** | stack.md·CLAUDE.md 에서 Storage 는 '제외(예외: 목소리 voices 만, ADR-020)' | 비공개 버킷 하나 더(사진만, 3MB). ADR-022 로 예외 확장 |
| 2 | **칸 추가** `minds.photo_path` + 저장소 권한 3개 | 데이터 모델·RLS 변경 | 초안 0038 그대로 |
| 3 | **개인정보처리방침·동의 문구**에 사진 | 문안 변경 | privacy.html 46·62·72행에 '사진' 추가(§5) |
| 4 | **알림 문구** 새 종류 `minds.photo` | 알림(받는 사람은 그대로: 주 간병인 뺀 가족 전원) | §3 문구 |
| 5 | 보관 기간 **90일 자동 삭제** | 목소리와 같게 | 기존 voice-cleanup 이 같이 지움 |

## 1. 화면 (사용자 눈)
### 1-1 주 간병인 — 남길 때 같이 (시안 ①②③)
- `mind-save`(이대로 남기기) 뒤 `S.mindPop` 을 **'ask' 대신 바로 'note'** 로. (오늘 한 마디가 이미 있으면 지금처럼 'done')
- 'note' 창(`vMindPop` 의 `note`): 글 칸 아래 한 줄 = `[🎙 말로 남기기] [📷 사진 보내기]`. 버튼 '남기기' → **'이대로 남기기'**, '닫기' 그대로.
  - 사진 고르면 그 자리 버튼이 `[작은 사진 · 사진 1장 · ×]` 로 바뀜(× = 붙인 사진 빼기).
  - '이대로 남기기' = 사진 올리기(있으면) → 한 마디·목소리·사진을 `saveMind` 한 번에. 서버 응답 뒤에만 토스트.
- 'done' 창: 한 마디 아래 사진 크게(`p-big`), 작은 글씨 '오늘 남긴 한 마디 · 사진 1장'. 사진만 보낸 날은 사진만.
- 'ask' 화면 코드는 남겨 둠(?demo 비교용·되돌리기 쉽게). 실사용·demo 모두 'note' 로 바로 감(사용자 결정이라 화면 기준).

### 1-2 주 간병인 — 그때 안 보냈으면 B (시안 ④⑤⑥)
- 쉼 탭 남긴 상태(`vMind` 포스터판, `!ed && rec`):
  - 사진 없음 → 한 마디(`.z-say`) 아래(한 마디도 없으면 `.z-data` 아래) **`<p class="p-none">오늘은 사진을 남기지 않으셨어요</p>`**, `.z-cta` 를 두 칸으로: `[📷 카메라] [다시 고르기]`.
  - 카메라 → 사진 고름 → `S.mindPhotoDraft={blob,url}` → 같은 자리에 `[사진] 사진 1장 · 아직 안 보냈어요 / ‘사진 보내기’를 누르면 가족에게 가요 [×]`, 카메라에 숫자 1, 큰 버튼 **'사진 보내기'**(data-act `mind-photo-send`).
  - 보낸 뒤 → `[사진] 오늘의 사진 · 가족에게 보냈어요 / 눌러서 크게 보기 · 바꾸기`, 카메라 사라지고 큰 버튼은 다시 '다시 고르기'. 누르면 크게 보기(1-3 의 ⑤와 같은 보기, 주 간병인은 아래 버튼 대신 '사진 바꾸기').
- '가족에게 보이기'가 꺼져 있으면 문구 뒤에 '(가족에게는 안 보여요)'를 붙인다 — 서버도 사진을 가림.

### 1-3 가족 (시안 ②③④⑤)
- ② `vKidMind`: 오늘 minds 에 사진이 있으면 `.bars3`(엄마 마음 날씨 막대) **위**에 큰 카드 `k-card` — 사진 4:3, 왼쪽 위 배지 '☁ 오늘 · 구름'(skyShort), 아래 한 마디(있으면)·'엄마가 오후 3:12에 남긴 사진'. 누르면 ⑤.
  - 지금 아래쪽 한 마디 카드(`kq3`)는 그대로(오늘 것이 큰 카드에 들어가면 kq3 는 어제 이전 한 마디).
- ③ 오늘 탭(`zToday(kid)` 의 `.z-tile.mood`): 사진이 있으면 칸 바탕을 사진 + 아래쪽 어둡게(`mood-ph`), 글자 흰색, 아래 '📷 사진 1장'. 누르면 지금처럼 엄마 마음 탭.
- ⑤ 크게 보기 `S.photoView=path`: 검은 바탕 전체, 위 '엄마 · 11월 25일 오후 3:12'·×, 사진(꽉 차게, 비율 유지), '☁ 구름 · 조금 흐려요', 한 마디, 아래 `[전화] [안부 보내기]`(전화 = 지금 kacts 의 전화와 같은 tel, 안부 = `compose text`). 뒤로 가기(backStep)로 닫힘.
- ④ 알림: §3.

### 1-4 `?demo`
- 사진은 서버에 안 올리고 폰 안 미리보기(URL.createObjectURL)만. 가족 화면 시연용으로 `S.minds` 오늘 행에 `photo` 를 넣어 같은 화면을 그린다.

## 2. 클라이언트 구현 메모
### 사진 고르기·줄이기
- `<input type="file" accept="image/*">` 를 숨겨 두고 버튼에서 `click()`. `capture` 는 넣지 않음 → 폰이 '사진 보관함 / 사진 찍기' 를 묻는다(아이폰 HEIC 는 Safari 가 JPEG 로 바꿔 줌).
- 줄이기 `shrinkPhoto(file)`: `createImageBitmap(file,{imageOrientation:'from-image'})`(없으면 `<img>`), 긴 쪽 1280px, `canvas.toBlob('image/jpeg', .82)` → 보통 0.2~0.5MB. 3MB 넘거나 디코드 실패 → "사진을 열지 못했어요. 다른 사진을 골라 주세요".
- 위치 정보(EXIF)는 캔버스로 다시 그리면서 빠짐 — 개인정보 측면에서 의도한 동작.

### db.js (목소리 함수 바로 아래, 같은 모양)
```js
async function uploadPhoto(blob) {          // photos/<room>/mind/<uuid>.jpg → 경로. 실패 null
  await uid(); const path = `${s.room}/mind/${crypto.randomUUID()}.jpg`;
  const { error } = await timed(sb().storage.from('photos').upload(path, blob, { contentType: 'image/jpeg', upsert: false }), 30000);
  return error ? (warn('uploadPhoto', error), null) : path; }
const photoUrls = {};                        // 서명 주소 1시간, 50분까지 다시 씀 (voiceUrl 과 같음)
async function photoUrl(path) { … createSignedUrl(path, 3600) … }
async function removePhoto(path) { … storage.from('photos').remove([path]) … }   // 바꿀 때 옛 파일(본인만)
```
- `saveMind(rec, share)` upsert 에 `photo_path: rec.photo || null` 추가. **주의**: 지금 saveMind 는 목소리를 rec.vpath 로 늘 같이 보냄 → 사진도 rec.photo 를 늘 같이(빠뜨리면 null 로 덮어씀).
- 불러오기: `minds_shared` select 에 `photo_path`, apply 에서 `photo: r.photo_path || null`.
- 내보내기 목록에 `uploadPhoto, photoUrl, removePhoto`.
- 화면의 `<img>` 는 서명 주소가 비동기라 vPlayer 처럼 `data-photo="경로"` 로 그리고 render 뒤에 채운다(`fillPhotos()` — 캐시에 있으면 바로).

### index.html 손댈 곳 (2026-11-25 기준 위치)
| 곳 | 지금 | 바꿈 |
|---|---|---|
| `case 'mind-save'` (≈4294행) | `S.mindPop=…?'done':'ask'` | `'done':'note'` |
| `vMindPop()` note (≈3065행) | voiceBtn 한 줄 + 닫기/남기기 | `.p-line`(voiceBtn + 사진 버튼/붙은 사진) + 닫기/**이대로 남기기** |
| `vMindPop()` done | 한 마디·목소리 | + 사진(`p-big`) |
| `case 'mind-note-save'` (≈4313행) | 목소리 올린 뒤 fin | 사진 초안이 있으면 `uploadPhoto` 먼저 → fin 에서 `r.photo` 넣고 saveMind, 옛 사진 removePhoto |
| 포스터 `window.vMind` (≈4752행) 남긴 상태 | z-say 뒤 바로 z-ctl | p-none / 초안 줄 / 보낸 줄 + z-cta 두 칸(카메라) |
| 새 act | — | `mind-photo-pick`(input 열기) · `mind-photo-x`(초안 빼기) · `mind-photo-send`(B 보내기) · `photo-view`/`photo-view-close` · `photo-change` — **붙이기 전에 `grep "case '이름'"` 로 겹침 확인**(agent-notes §4) |
| `vKidMind()` (≈3670행) | bars3 부터 | 앞에 k-card |
| `zToday` 엄마 마음 칸 (≈4738행) | 노란 칸 | 사진이면 mood-ph |
| `render()` 끝 | — | `S.photoView` 겹 화면 + fillPhotos() |
| `backStep` | — | photoView 닫기 |
| CSS | — | 시안 `docs/mind-photo/make3.js`·`make2.js` 의 p-line·p-pb·p-none·p-sent·p-x·k-card·mood-ph·vw 그대로(색은 var(--zink)/--zbg) |
| `sw.js` push | icon·badge | `image: d.image` 추가(안드로이드 큰 사진), CACHE 번호 올림 |

## 3. 서버
- 마이그레이션 0038(**적용됨 2026-11-25**): `minds.photo_path`, `minds_shared` 에 photo_path(share 로 가림), `minds_push` 가 사진이 새로 붙으면 **`minds.photo`**, 버킷 `photos`, 정책 photos_insert(주 간병인·자기 방 `<room>/mind/`)·photos_select(같은 방 + 본인이거나 그 minds 행 share)·photos_delete(본인).
  - 중복 막기 열쇠가 `minds.insert:행id:day:받는사람`(하루 한 번)이라, 사진은 day 에 파일 이름을 붙여 보낸다 → 나중에 B 로 보내도, 바꿔도 다시 감. 한 마디와 사진을 한 번에 보내면 `minds.photo` 하나만 감(두 번 울리지 않음).
- send-push (`supabase/functions/send-push/index.ts`):
  - 받는 사람 `case "minds.photo": return others;`(minds.insert 와 같음).
  - 문구 `case "minds.photo"`: 제목 `${carer} 오늘 마음 날씨 · ${word} · 사진 1장`, 본문 한 마디 있으면 `“…”` 없으면 `사진을 보내셨어요`, tag `mind:${day앞10자}`(같은 날 알림을 덮어씀).
  - 사진: `admin().storage.from('photos').createSignedUrl(record.photo_path, 7*86400)` → msg.image (안드로이드 알림 큰 사진. 아이폰은 무시). 실패해도 글 알림은 보냄.
  - 맨 위 입력 주석에 minds.photo 추가.
- voice-cleanup: `minds` 의 `photo_path` 도 90일 지나면 `photos` 버킷에서 지우고 칸 비우기(목소리와 같은 반복문에 한 단락). 배포 `npx -y supabase@latest functions deploy voice-cleanup --no-verify-jwt --remote=iopooykizpovoofzejbn --yes`, send-push 도 하나씩.
- 운영자 페이지 `admin.html` KIND 표에 `'minds.photo':'마음 날씨 사진'`.

## 4. 권한 (permissions.md 표 먼저 — 승인 뒤 '제안' 표시 지움)
| 기능 | 주 간병인 | 가족 | 메모 |
|---|---|---|---|
| 마음 날씨 사진 올리기 | O | X | 하루 한 장(바꾸면 덮어씀). Storage photos `<room>/mind/` |
| 보기 | O | '가족에게 보이기' 켠 날만 | 뷰·Storage 정책 둘 다 share 로 가림 |
| 지우기 | 본인 | X | 90일 뒤 자동 삭제 |

## 5. 개인정보처리방침 (확인 뒤 반영할 문장 초안)
- 46행 사용 기록: '… 직접 남긴 목소리 녹음(…)' 뒤에 **', 마음 날씨에 붙인 사진(하루 한 장)'**.
- 62행: '마음 날씨 한 마디는 …' 뒤에 **'마음 날씨 사진도 같은 규칙이에요. 사진의 위치 정보는 올리기 전에 지워요.'**
- 72행: '목소리 녹음은 90일이 지나면 …' → **'목소리 녹음과 마음 날씨 사진은 90일이 지나면 자동으로 지웁니다.'**
- Docs 동의서 원본(두 번째 탭)에도 같은 문장 — 사용자 확인 필요(CLAUDE.md 리마인드).

## 6. 구현 순서 (요청 오면 그대로)
1. §0 다섯 가지 확인 → adr.md ADR-022 '제안'→'결정', stack.md·CLAUDE.md Storage 예외에 photos 추가, permissions.md 줄 확정.
2. ~~마이그레이션 적용~~ — 2026-11-25 완료(버킷 photos 비공개 3MB·정책 photos_insert/select/delete·minds.photo_path·뷰 photo_path·security_invoker·anon 권한 없음·트리거에 minds.photo 확인).
3. send-push → voice-cleanup 배포(하나씩).
4. db.js(§2) → index.html(§2 표) → sw.js. `<script>` 블록 `new Function` 파싱 검사.
5. 미리보기 서버(static 5173): localhost(주 간병인)+127.0.0.2(가족) 로 테스트 방 → ①~⑥·②~⑤ 확인, notification_log 에 minds.photo sent/no_subscription. 테스트 방·파일은 같은 턴에 삭제.
6. privacy.html 문장, design/test/todo/log/agent-notes, 커밋·푸시·curl 확인.
7. 실기기: 아이폰 앨범·카메라(HEIC), 안드로이드 갤러리, 알림 큰 사진(안드로이드), 카톡 안 브라우저(파일 고르기 막힘 여부).

## 7. 위험·남는 구멍
- 카톡 안 브라우저·일부 웹뷰는 파일 고르기가 막힐 수 있음 → "사진을 고를 수 없어요. 홈 화면 앱에서 해 주세요".
- 아이폰 알림엔 사진이 안 나옴(웹 푸시 한계) → 문구에 '사진 1장'.
- 무료 플랜 Storage 1GB: 3가족 × 하루 1장 × 0.4MB × 90일 ≈ 110MB — 충분.
- 사진 내용 검열 없음(가족방 안에서만 보임).
