/* 곁에 — 처방전·소견서 찍기 (B안: 이 폰 안에서만 읽기) · rx-design.md
   2단계(화면만, 2026-12-01): 시안 docs/prototype/gyeote_rx_prototype.html 의 흐름·문구를 앱 구조로 다시 짠 것.
   - 겹 화면은 #app 밖의 #rxLayer 에 따로 그려요. 앱 render()가 돌아도 이 화면은 다시 그려지지 않아서
     읽는 동안 깜빡임이 없고(사용자 요청 §10-2), 입력 중 커서도 그대로예요.
   - 【임시】 표시가 붙은 곳은 2단계용 예시(시안 값)예요. 3단계(진짜 읽기)·5단계(서버 저장)에서 바꿔요.
     지금은 '넣기'가 이 폰 화면에만 반영되고 서버에 저장하지 않아요.
   - 사진·읽은 글은 console 에도 남기지 않아요. 밖으로 나가는 것은 하나뿐: 따로 동의한 사람이 'AI로 읽기'를 누를 때의
     약 표 부분 사진(rx-ai-design.md, 아래 'AI로 읽기' 묶음). 서버가 꺼져 있거나 허용 안 한 가족방이면 예전 그대로예요. */
(function () {
  'use strict';
  if (window.rxBack) return;

  /* ── 상태 (앱 S 와 따로. S.rx 는 '열려 있음' 표시만 — 뒤로 가기(backStep)가 봐요) ── */
  const L = { step: null, type: 'rx', consent: false, c1: false, c2: false,
    photo: null, pw: 0, ph: 0, pts: null, stream: null, rx: null, op: null, readT: [], fresh: [], snap: null, toastT: [] };
  /* 이 층은 #app 밖이라 앱 esc(호칭 바꿔 끼우기 표시 포함) 대신 기본 이스케이프만 */
  const T = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  /* 앱의 S·isoDay·whoAmI·render 는 let/const 라 window 에 없어요 → typeof 로 확인 */
  const AS = () => (typeof S !== 'undefined' ? S : null);
  const today = () => (typeof isoDay === 'function' ? isoDay(0) : new Date().toISOString().slice(0, 10));
  const me = () => (typeof whoAmI === 'function' ? whoAmI() : '');
  const rerender = () => { const s_ = AS(); if (s_) s_._keep = true; if (typeof render === 'function') render(); };
  const ptName = () => { const s_ = AS(); return T(s_ && s_.pt ? s_.pt : ''); };
  const KDAY = ['일', '월', '화', '수', '목', '금', '토'];

  /* ── 아이콘 ── */
  const IC = {
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M7 7l10 10M17 7L7 17"/></svg>',
    ck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    img: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M3.5 16l5-5 4 4 3-3 5 5"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>'
  };

  /* ── 크기·모양 (시안의 보통/큰 글씨 값을 그대로 옮김. 큰 글씨는 #app.bigtext 를 따라 .big) ── */
  const CSS = `
#rxLayer{position:fixed;z-index:400;pointer-events:none;font-family:var(--fb);color:#151515;
  --rx-sub:14px;--rx-body:15px;--rx-title:17px;--rx-item:16px;--rx-btn:15px;--rx-tag:13px;--rx-btnH:44px;--rx-rowH:54px;--rx-sheetH:27px}
#rxLayer.big{--rx-sub:16px;--rx-body:17px;--rx-title:20px;--rx-item:19px;--rx-btn:17px;--rx-tag:15px;--rx-btnH:52px;--rx-rowH:64px;--rx-sheetH:30px}
#rxLayer>*{pointer-events:auto}
#rxLayer .sc-wrap{position:absolute}
#rxLayer button{font-family:var(--fb);cursor:pointer;-webkit-tap-highlight-color:transparent}
#rxLayer :focus-visible{outline:3px solid #F2B43C;outline-offset:2px}
#rxLayer .sc-head b{font-size:var(--rx-title)}
.rx-seg{position:absolute;left:50%;top:calc(env(safe-area-inset-top) + 72px);transform:translateX(-50%);display:flex;padding:4px;border-radius:999px;background:rgba(255,255,255,.14);z-index:2}
.rx-seg button{border:0;background:none;color:#fff;font-size:var(--rx-btn);font-weight:700;height:calc(var(--rx-btnH) - 8px);padding:0 18px;border-radius:999px}
.rx-seg button[aria-checked="true"]{background:#fff;color:#151515}
.rx-alb{display:flex;flex-direction:column;align-items:center;gap:4px;color:#fff;font-size:12.5px;font-weight:600;cursor:pointer;width:56px}
.rx-alb .sc-alb{display:grid}
#rxLayer .sc-tip{font-size:var(--rx-sub)}#rxLayer .sc-tip b{font-size:var(--rx-body)}
/* 모서리 맞추기 */
.rx-cbox{position:absolute;left:0;right:0;display:flex;align-items:center;justify-content:center}
.rx-crop{position:relative;touch-action:none}
.rx-crop img{display:block;width:100%;height:100%;object-fit:fill;border-radius:4px}
.rx-crop svg{position:absolute;inset:0;width:100%;height:100%;overflow:hidden;pointer-events:none}
.rx-hdl{position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;border:0;padding:0;background:none;touch-action:none}
.rx-hdl::after{content:"";position:absolute;left:11px;top:11px;width:22px;height:22px;border-radius:50%;background:#F2B43C;box-shadow:0 0 0 3px #151515,0 2px 8px rgba(0,0,0,.4)}
.rx-lock{display:inline-flex;align-items:center;gap:6px;margin:10px auto 0;height:30px;padding:0 12px;border-radius:999px;background:rgba(255,255,255,.14);color:#fff;font-size:13px;font-weight:600}.rx-lock svg{width:14px;height:14px}
.rx-two{display:flex;gap:10px;padding:16px 20px calc(env(safe-area-inset-bottom) + 24px)}
.rx-two button{flex:1;display:flex;align-items:center;justify-content:center;height:calc(var(--rx-btnH) + 10px);border-radius:16px;border:0;font-size:var(--rx-btn);font-weight:700}
.rx-two .l{background:rgba(255,255,255,.14);color:#fff}.rx-two .r{background:#F2B43C;color:#151515}
.rx-cfoot{position:absolute;left:0;right:0;bottom:0;text-align:center}
/* 읽는 단계 (진행할 때 표시만 바뀜) */
.rx-steps{display:flex;flex-direction:column;gap:12px;padding:0 0 calc(env(safe-area-inset-bottom) + 56px) 96px}
.rx-steps div{display:flex;align-items:center;gap:10px;font-size:var(--rx-item);font-weight:600;color:rgba(255,255,255,.4);transition:color .3s}
.rx-steps i{width:22px;height:22px;border-radius:50%;border:2px solid currentColor;flex:none;display:grid;place-items:center;color:#151515;transition:background .3s,border-color .3s}
.rx-steps i svg{width:14px;height:14px;opacity:0}
.rx-steps .on{color:#fff}.rx-steps .on i{border-color:#F2B43C}
.rx-steps .done{color:#fff}.rx-steps .done i{background:#F2B43C;border-color:#F2B43C}.rx-steps .done i svg{opacity:1}
.sc-wrap.rx-sheeted .sc-bar,.sc-wrap.rx-sheeted .cn{animation:none!important}
.rx-still{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:.55}
/* 아래 시트 (동의·처방전·소견서) */
.rx-dim{position:absolute;inset:0;z-index:401;background:rgba(0,0,0,.45);animation:rxFade .25s ease both}
.rx-sheet{position:absolute;z-index:402;left:0;right:0;bottom:0;max-height:calc(100% - 54px);overflow:auto;background:#F4F3EF;color:#151515;border-radius:28px 28px 0 0;padding:10px 18px calc(env(safe-area-inset-bottom) + 28px);animation:rxUp .42s cubic-bezier(.2,.8,.2,1) both;overscroll-behavior:contain}
.rx-sheet.tall{top:54px}
.rx-sheet.still,.rx-dim.still{animation:none}
.rx-sheet.leaving{animation:rxDown .3s ease both}.rx-dim.leaving{animation:rxFadeOut .3s ease both}
@keyframes rxUp{from{transform:translateY(100%)}to{transform:none}}@keyframes rxDown{to{transform:translateY(100%)}}
@keyframes rxFade{from{opacity:0}}@keyframes rxFadeOut{to{opacity:0}}
.rx-grab{width:40px;height:5px;border-radius:3px;background:rgba(21,21,21,.18);margin:0 auto 12px}
.rx-top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:6px}
.rx-top small{font-size:var(--rx-sub);color:rgba(21,21,21,.6);font-weight:600}
.rx-top h2{font-family:var(--fd);font-weight:400;font-size:var(--rx-sheetH);line-height:1.2;margin:4px 0 0}
.rx-circ{width:48px;height:48px;border-radius:50%;border:0;background:#151515;color:#fff;display:grid;place-items:center;flex:none}.rx-circ svg{width:20px;height:20px}
.rx-lab{font-size:var(--rx-sub);font-weight:700;color:rgba(21,21,21,.55);margin:16px 4px 8px}
.rx-grp{background:#fff;border-radius:20px;padding:2px 14px}
.rx-row{display:flex;align-items:center;gap:12px;width:100%;min-height:var(--rx-rowH);padding:10px 0;border:0;background:none;text-align:left;color:#151515}
.rx-grp>*+*{border-top:1px solid rgba(21,21,21,.07)}
.rx-row b,.rx-num b{display:block;font-size:var(--rx-item)}
.rx-row .s,.rx-num .s{display:block;font-size:calc(var(--rx-body) - .5px);color:rgba(21,21,21,.6);margin-top:3px}
.rx-ck{width:26px;height:26px;border-radius:50%;border:2px solid rgba(21,21,21,.22);display:grid;place-items:center;flex:none;color:#151515;background:transparent;padding:0}
.rx-ck svg{width:15px;height:15px;opacity:0}.rx-ck.on{background:#F2B43C;border-color:#F2B43C}.rx-ck.on svg{opacity:1}
.rx-row[aria-pressed="false"] .rx-tx,.rx-num.off .rx-tx{opacity:.4}
.rx-tag{font-style:normal;font-size:var(--rx-tag);font-weight:700;border-radius:999px;padding:4px 9px;flex:none;color:rgba(21,21,21,.6);background:rgba(21,21,21,.06)}
.rx-tag.new{background:#151515;color:#F2B43C}
.rx-legend{display:flex;flex-wrap:wrap;gap:12px;font-size:var(--rx-sub);font-weight:700;margin:6px 4px 0;min-height:22px;align-items:center}
.rx-legend span{display:inline-flex;align-items:center;gap:6px}.rx-legend i{width:12px;height:12px;border-radius:4px;display:inline-block}
.rx-legend .done{color:#2F7D5B}.rx-legend .done svg{width:15px;height:15px}
.rx-flag{margin:10px 0;padding:12px;border-radius:16px;background:#FFF6DC;box-shadow:inset 0 0 0 2px #F2B43C;display:flex;flex-direction:column;gap:10px}
.rx-flag.ok{background:#F6F5F0;box-shadow:inset 0 0 0 1.5px rgba(21,21,21,.1)}
.rx-flag .h{display:flex;gap:10px;align-items:flex-start}.rx-flag .q{width:26px;height:26px;border-radius:50%;background:#F2B43C;color:#151515;display:grid;place-items:center;font-weight:800;flex:none}.rx-flag .q svg{width:15px;height:15px}
.rx-flag .h b{display:block;font-size:var(--rx-item)}.rx-flag small{display:block;font-size:var(--rx-sub);color:rgba(21,21,21,.6);margin-top:3px}
.rx-mono{font-family:ui-monospace,Menlo,Consolas,monospace;background:rgba(21,21,21,.06);border-radius:5px;padding:0 4px}
.rx-cand{display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;min-height:var(--rx-btnH);padding:8px 14px;border-radius:14px;border:1.5px solid rgba(21,21,21,.14);background:#fff;color:#151515;font-size:var(--rx-btn);font-weight:700;text-align:left}
.rx-cand small{display:block;font-size:calc(var(--rx-sub) - 1px);font-weight:500;color:rgba(21,21,21,.6);margin-top:2px}
.rx-cand.on{border-color:#151515;box-shadow:inset 0 0 0 1px #151515}.rx-cand svg{width:18px;height:18px;color:#F2B43C;flex:none}
.rx-cands2{display:flex;gap:6px}.rx-cands2 .rx-cand{flex:1;justify-content:center;text-align:center}
.rx-typein input{width:100%;height:var(--rx-btnH);border-radius:12px;border:1.5px solid rgba(21,21,21,.2);padding:0 12px;font:500 var(--rx-body) var(--fb);background:#fff;box-sizing:border-box}
.rx-sugg{display:flex;flex-direction:column;margin-top:6px;background:#fff;border-radius:12px;overflow:hidden;box-shadow:inset 0 0 0 1.5px rgba(21,21,21,.1)}
.rx-sugg button{border:0;background:none;text-align:left;min-height:var(--rx-btnH);padding:0 12px;font-size:var(--rx-body);font-weight:600;color:#151515}.rx-sugg button+button{border-top:1px solid rgba(21,21,21,.07)}
.rx-sugg span{padding:12px;font-size:var(--rx-sub);color:rgba(21,21,21,.6)}
.rx-flag .ft{display:flex;justify-content:space-between;align-items:center;gap:8px}.rx-flag .ft small{margin:0;color:#6B4A12}
.rx-link{border:0;background:none;color:#151515;font-size:var(--rx-sub);font-weight:700;text-decoration:underline;text-underline-offset:3px;min-height:36px;padding:0 2px;flex:none}
.rx-num{padding:12px 0 14px;display:flex;flex-direction:column;gap:10px}
.rx-num .hd{display:flex;align-items:center;gap:12px}
.rx-nums{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.rx-nums label{display:flex;flex-direction:column;gap:4px;font-size:var(--rx-sub);font-weight:700;color:rgba(21,21,21,.6)}
.rx-nums input{height:var(--rx-btnH);border-radius:12px;border:1.5px solid rgba(21,21,21,.18);padding:0 10px;font:700 var(--rx-item) var(--fb);color:#151515;background:#fff;width:100%;box-sizing:border-box}
.rx-nums label.bad{color:#A23B20}.rx-nums label.bad input{border-color:#C24A2C;background:#FCEDE8;box-shadow:inset 0 0 0 1px #C24A2C}
.rx-warn{margin:0;font-size:var(--rx-sub);font-weight:700;color:#A23B20;line-height:1.45}.rx-warn.ok{color:#2F7D5B;font-weight:600}
.rx-note{font-size:var(--rx-sub);color:rgba(21,21,21,.65);margin:16px 4px 0;line-height:1.5}.rx-note b{color:#151515}
.rx-ok{display:flex;align-items:center;justify-content:center;width:100%;min-height:calc(var(--rx-btnH) + 12px);margin-top:14px;border:0;border-radius:18px;background:#151515;color:#fff;font-size:calc(var(--rx-btn) + 2px);font-weight:700;padding:0 14px;text-align:center}
.rx-ok:disabled{background:rgba(21,21,21,.25);color:#fff;cursor:default}
.rx-fine{text-align:center;font-size:calc(var(--rx-sub) - 1px);color:rgba(21,21,21,.55);margin:10px 0 0}
/* 동의 */
.rx-cbox2{display:flex;gap:12px;align-items:flex-start;width:100%;padding:14px;border-radius:18px;border:0;background:#fff;text-align:left;color:#151515;margin-top:10px}
.rx-cbox2 b{display:block;font-size:var(--rx-item)}.rx-cbox2 .s{display:block;font-size:var(--rx-sub);color:rgba(21,21,21,.65);margin-top:4px;line-height:1.5}
/* 소견서 */
.rx-chips{display:flex;flex-wrap:wrap;gap:8px}
.rx-chip{display:inline-flex;align-items:center;gap:6px;min-height:var(--rx-btnH);padding:0 14px;border-radius:999px;border:1.5px solid rgba(21,21,21,.16);background:#fff;color:#151515;font-size:var(--rx-btn);font-weight:700}
.rx-chip small{font-weight:500;color:rgba(21,21,21,.6);font-size:var(--rx-sub)}.rx-chip.on{border-color:#151515;box-shadow:inset 0 0 0 1px #151515}.rx-chip svg{width:16px;height:16px;color:#F2B43C}
.rx-chip:disabled{opacity:.7;cursor:default}
/* 소견서 문장 칩 (12-02 시안 1+3+4): 구역 카드 · 의심 표시 노란 띠 · 낱말 나누기 · 종이 조각 */
.rx-osec{background:#fff;border-radius:18px;padding:12px;margin-top:10px}
.rx-osh{display:flex;align-items:center;gap:8px;font-size:var(--rx-body);font-weight:800;margin:0 0 8px}.rx-osh i{font-style:normal;font-weight:600;font-size:calc(var(--rx-sub) - 1px);color:rgba(21,21,21,.5);margin-left:auto;text-align:right}
.rx-osh .dot{width:9px;height:9px;border-radius:50%;flex:none}
.rx-ocs{display:flex;flex-wrap:wrap;gap:6px}
.rx-oc{min-height:var(--rx-btnH);padding:6px 12px;border-radius:14px;border:1.5px solid rgba(21,21,21,.14);background:#fff;font:600 var(--rx-body)/1.35 var(--fb);color:#151515;display:inline-flex;align-items:center;gap:6px;text-align:left;max-width:100%}
.rx-oc b{font:800 calc(var(--rx-tag) - 1px) var(--fb);background:#EEF2FB;color:#2F5FC4;border-radius:6px;padding:2px 5px;flex:none}
.rx-oc.on{background:#151515;color:#fff;border-color:transparent}.rx-oc.on b{background:#F2B43C;color:#151515}
.rx-oc svg{width:14px;height:14px;color:#F2B43C;flex:none}.rx-oc.nocode{border-style:dashed}
.rx-oc.fl{width:100%;border-radius:14px 14px 0 0;box-shadow:inset 0 0 0 2px #F2B43C}
.rx-oc.op{border-radius:14px 14px 0 0}
.rx-oc em{font:700 calc(var(--rx-sub) - 1px) var(--fb);font-style:normal;color:#7FA6F5;margin-left:auto;padding-left:6px;white-space:nowrap}.rx-oc:not(.on) em{color:#2F5FC4}
.rx-oc.dup{background:#F1F0EB;border:1.5px dashed rgba(21,21,21,.28);color:rgba(21,21,21,.68);flex-wrap:wrap}.rx-oc u{text-decoration:none;font:800 calc(var(--rx-tag) - 1px) var(--fb);background:#DCEBE3;color:#1F5B41;border-radius:6px;padding:3px 7px;white-space:nowrap}
.rx-olost{flex-wrap:wrap;padding:8px 10px 10px}.rx-olost>span{flex:1 1 100%}.rx-olost>div{display:flex;flex-wrap:wrap;gap:6px}.rx-olost button{min-height:44px}
.rx-odup{margin:12px 0 0;padding:13px 14px;border-radius:16px;background:#E7F1EC;color:#1F5B41;font-size:var(--rx-body);font-weight:600;line-height:1.45}.rx-odup b{display:block;font-size:var(--rx-item);font-weight:800}
.rx-ofl{width:100%;display:flex;align-items:center;gap:8px;background:#FFF4D6;border-radius:0 0 12px 12px;margin-top:-6px;padding:6px 8px 6px 10px;font-size:calc(var(--rx-sub) - 1px);font-weight:600;color:#6B4A12}
.rx-ofl span{flex:1;line-height:1.4}.rx-ofl button{border:0;border-radius:999px;padding:0 11px;min-height:34px;font:800 calc(var(--rx-sub) - 1px) var(--fb);background:#151515;color:#fff;white-space:nowrap}
.rx-ofl button.k{background:none;color:#6B4A12;text-decoration:underline;text-underline-offset:3px;padding:0 4px}
.rx-owp{width:100%;background:#F6F5F0;border-radius:14px;padding:8px}.rx-oc.op+.rx-owp{margin-top:-6px;border-radius:0 0 14px 14px}
.rx-owp p{margin:0 2px 6px;font-size:calc(var(--rx-sub) - 1px);color:rgba(21,21,21,.6);font-weight:600}
.rx-ow{min-height:36px;padding:0 11px;border-radius:999px;border:1.5px solid rgba(21,21,21,.14);background:#fff;font:600 var(--rx-sub) var(--fb);color:#151515;display:inline-flex;align-items:center;gap:4px}
.rx-ow.on{background:#151515;color:#fff;border-color:transparent}.rx-ow svg{width:12px;height:12px;color:#F2B43C}
.rx-ow.dx{background:#EEF2FB;border-color:#2F5FC4;color:#2F5FC4;font-weight:800;opacity:1}
.rx-osp{display:flex;gap:6px;margin-top:8px}.rx-osp button{flex:1;min-height:42px;border-radius:12px;border:0;padding:4px 6px;font:800 calc(var(--rx-sub) - 1px)/1.25 var(--fb);background:#151515;color:#fff}.rx-osp button.b{background:#2F5FC4}
/* (12-03 시안 J1) 칩 아래 띠 — 모든 칩을 어느 구역으로든 옮기기 */
.rx-oc.mv{width:100%;border-radius:14px 14px 0 0;box-shadow:inset 0 0 0 2px #151515}
.rx-omv{width:100%;background:#fff;border:2px solid #151515;border-top:0;border-radius:0 0 14px 14px;margin-top:-6px;padding:10px}
.rx-omv p{margin:0 2px 8px;font-size:calc(var(--rx-sub) - 1px);font-weight:700;color:rgba(21,21,21,.55)}
.rx-omv .b{display:flex;gap:6px}.rx-omv .b button{flex:1;min-height:44px;border:0;border-radius:12px;color:#fff;font:800 var(--rx-sub) var(--fb);padding:0 4px;text-align:center;justify-content:center}
.rx-omv .f{text-align:right;margin-top:6px}.rx-omv .f button{border:0;background:none;font:700 calc(var(--rx-sub) - 1px) var(--fb);color:#151515;text-decoration:underline;text-underline-offset:3px;min-height:34px;padding:0 2px}
.rx-ocrop{width:100%;display:flex;gap:8px;align-items:stretch;margin-top:2px}
.rx-ocrop>i{flex:none;width:62px;border-radius:8px;background:#E8E4DA;font:700 11.5px/1.3 var(--fb);font-style:normal;color:#6E6A63;display:grid;place-items:center;text-align:center;padding:4px 0}
.rx-ocrop>div{flex:1;min-width:0;background:#fff;border:1px solid #DDD8CC;border-radius:8px;overflow:hidden;display:flex;align-items:center;min-height:40px}
.rx-ocrop canvas{display:block;width:auto;max-width:100%;max-height:56px;height:auto}
.rx-form{display:flex;flex-direction:column;gap:12px;margin-top:14px}
.rx-form label{display:flex;flex-direction:column;gap:6px;font-size:var(--rx-sub);font-weight:700;color:rgba(21,21,21,.6)}.rx-form label span{font-weight:500}
.rx-form input,.rx-form textarea{border-radius:12px;border:1.5px solid rgba(21,21,21,.18);padding:10px 12px;font:500 var(--rx-body) var(--fb);color:#151515;background:#fff;box-sizing:border-box;width:100%}
.rx-form input{height:var(--rx-btnH)}.rx-form textarea{resize:vertical;min-height:84px;line-height:1.5}
#rxLayer .z-ticket{margin-top:0}#rxLayer .z-ticket::before,#rxLayer .z-ticket::after{background:#F4F3EF}
.rx-raw{margin-top:14px;font-size:var(--rx-sub)}.rx-raw summary{font-weight:700;cursor:pointer;min-height:36px;display:flex;align-items:center}.rx-raw p{white-space:pre-wrap;background:#fff;border-radius:12px;padding:12px;margin:6px 0 0;line-height:1.55}
/* F-3 약 카드 (12-02) */
.rx-card{background:#fff;border-radius:20px;padding:14px;margin-bottom:10px}
.rx-card.flag{background:#FFF6DC;box-shadow:inset 0 0 0 2px #F2B43C}
.rx-card.open{background:#FFF8E6;box-shadow:inset 0 0 0 2px #F2B43C}
.rx-card.fresh{box-shadow:inset 0 0 0 2px #F2B43C}
.rx-chd{display:flex;align-items:flex-start;gap:10px}.rx-chd .rx-tx{flex:1;min-width:0}
.rx-chd b{display:block;font-size:calc(var(--rx-item) + 3px);line-height:1.3}
.rx-chd .s{display:block;font-size:calc(var(--rx-body) - .5px);color:rgba(21,21,21,.6);margin-top:3px}
.rx-klab{font-size:var(--rx-sub);font-weight:700;color:rgba(21,21,21,.6);margin:12px 2px 6px}
.rx-kc{display:flex;flex-wrap:wrap;gap:6px}
.rx-ulab{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.rx-ulab small{font-size:calc(var(--rx-sub) - 2px);font-weight:600;color:rgba(21,21,21,.45)}
.rx-uc{display:flex;gap:6px}.rx-uc.rx-uc3{margin-top:8px}
.rx-uc button{flex:1 1 0;min-width:0;min-height:44px;padding:0 4px;border-radius:999px;border:1.5px solid rgba(21,21,21,.16);background:#fff;font-size:var(--rx-btn);font-weight:700;color:#151515;display:inline-flex;align-items:center;justify-content:center;gap:2px;white-space:nowrap}
.rx-uc button.on{background:#151515;color:#fff;border-color:transparent}.rx-uc button.on svg{width:13px;height:13px;color:#F2B43C;flex:none}
.rx-uc.rx-uc3 button.on{background:#1E6B66}.rx-uc.dim button{opacity:.4}
.rx-uh{font-size:calc(var(--rx-sub) - 1px);font-weight:600;color:rgba(21,21,21,.55);margin:6px 2px 0;line-height:1.45}.rx-uh b{color:#1E6B66}.rx-uh.warn{color:#A23B20}
.rx-am{background:#F2B43C;color:#151515;border-radius:7px;padding:1px 7px;font-weight:800;white-space:nowrap}
.rx-hot{background:#E3F1EE;color:#1E6B66;border-radius:6px;padding:0 4px;font-weight:700}
.rx-q2{font-size:var(--rx-sub);font-weight:700;color:#6B4A12;margin:12px 0 6px}.rx-q2.dim,.rx-q2 .dim{color:rgba(21,21,21,.55);font-weight:600}
.rx-best{display:flex;align-items:center;gap:10px;background:#fff;border-radius:16px;padding:12px 12px 12px 14px;margin-top:10px;border:1.5px solid rgba(21,21,21,.1)}.rx-best.col{display:block}
.rx-best .t{flex:1;min-width:0;display:block}.rx-best small{display:block;font-size:calc(var(--rx-sub) - 1px);font-weight:600;color:rgba(21,21,21,.55)}
.rx-best b{display:block;font-size:calc(var(--rx-item) + 2px);font-weight:800;margin-top:2px;word-break:keep-all}
.rx-best .y{flex:none;min-height:44px;padding:0 16px;border:0;border-radius:999px;background:#151515;color:#F2B43C;font-size:var(--rx-btn);font-weight:800}
.rx-best .y.wide{display:block;width:100%;min-height:48px;margin-top:10px}.rx-best .y:disabled{background:rgba(21,21,21,.1);color:rgba(21,21,21,.5)}
.rx-cc{display:flex;flex-wrap:wrap;gap:6px}
.rx-cc button{min-height:42px;padding:6px 13px;border-radius:999px;border:1.5px solid rgba(21,21,21,.16);background:#fff;font-size:var(--rx-btn);font-weight:700;color:#151515;display:inline-flex;align-items:center;gap:5px;text-align:left}
.rx-cc button.no{border-style:dashed;color:rgba(21,21,21,.6);font-weight:600}
.rx-cc em{font-style:normal;font-size:11.5px;font-weight:700;color:#2F7D5B;background:#E6F3EC;border-radius:999px;padding:1px 6px}
.rx-best mark,.rx-cc mark{background:#FFD978;color:inherit;border-radius:3px;padding:0 1px}
.rx-mg{display:flex;flex-wrap:wrap;gap:6px}.rx-mg button{flex:1 1 0;min-width:72px;min-height:42px;padding:0 6px;text-align:center;justify-content:center;border-radius:12px;border:1.5px solid rgba(21,21,21,.16);background:#fff;font-size:var(--rx-btn);font-weight:700;color:#151515}
.rx-mg button.on{background:#151515;color:#fff;border-color:transparent}
.rx-picked{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px;background:#F6F5F0;border-radius:12px;padding:8px 10px;font-size:var(--rx-sub);font-weight:600;color:rgba(21,21,21,.65)}
.rx-picked .undo{margin-left:auto;border:0;background:none;padding:4px 0;font-size:var(--rx-sub);font-weight:700;color:#2F5FC4;text-decoration:underline}
.rx-kc button{min-height:calc(var(--rx-btnH) - 6px);padding:0 14px;border-radius:999px;border:1.5px solid rgba(21,21,21,.16);background:#fff;font-size:var(--rx-btn);font-weight:700;color:#151515}
.rx-kc button.on{color:#fff;border-color:transparent}
.rx-kf{margin-top:10px}.rx-kf label{display:flex;flex-direction:column;gap:5px;font-size:var(--rx-sub);font-weight:700;color:rgba(21,21,21,.6)}
.rx-kf input{width:100%;box-sizing:border-box;min-height:var(--rx-btnH);border-radius:12px;border:1.5px solid rgba(21,21,21,.18);padding:0 12px;font:600 var(--rx-item) var(--fb);color:#151515;background:#fff}
.rx-big{display:flex;gap:8px;margin-top:12px}
.rx-big button{flex:1;display:flex;align-items:center;justify-content:center;min-height:calc(var(--rx-btnH) + 4px);border-radius:14px;border:0;font-size:var(--rx-btn);font-weight:700}
.rx-big .c{background:#EAF0FB;color:#2F5FC4}.rx-big .r{background:rgba(194,74,44,.1);color:#A23B20}
.rx-dz{display:flex;align-items:stretch;gap:8px;margin-top:12px}.rx-dz>div{flex:1;min-width:0;border-radius:14px;background:#fff;padding:10px 12px;box-shadow:inset 0 0 0 1.5px rgba(21,21,21,.12)}.rx-dz .n{box-shadow:inset 0 0 0 2px #151515}
.rx-dz small{display:block;font-size:var(--rx-sub);font-weight:600;color:rgba(21,21,21,.6)}.rx-dz b{display:block;font-size:calc(var(--rx-item) + 7px);font-weight:800;margin-top:2px;overflow-wrap:anywhere}.rx-dz i{font-style:normal;align-self:center;font-size:20px;font-weight:800;color:#6B4A12}
.rx-big .p{background:#151515;color:#fff}.rx-big .p:disabled{background:rgba(21,21,21,.25)}.rx-big .w{background:#fff;color:#151515;box-shadow:inset 0 0 0 1.5px rgba(21,21,21,.18)}
.rx-dz.nm b{font-size:var(--rx-item);line-height:1.3}
.rx-dzf{display:flex;justify-content:space-between;gap:8px;margin-top:6px}.rx-tag.chg{background:#F2B43C;color:#151515}
.rx-cands{display:flex;flex-direction:column;gap:6px;margin-top:10px}
.rx-gone{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px;margin-bottom:10px;border-radius:16px;background:rgba(21,21,21,.05);font-size:var(--rx-sub);font-weight:600;color:rgba(21,21,21,.6)}
.rx-gone button{border:0;background:none;font-size:var(--rx-sub);font-weight:800;color:#151515;text-decoration:underline;text-underline-offset:3px;min-height:36px}
.rx-sum{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 2px}
.rx-sum button{min-height:36px;padding:0 12px;border-radius:999px;border:1.5px solid rgba(21,21,21,.14);background:#fff;font-size:14px;font-weight:700;color:#151515}
.rx-addm{display:flex;align-items:center;justify-content:center;width:100%;min-height:calc(var(--rx-btnH) + 4px);margin:2px 0 4px;border-radius:16px;border:1.5px dashed rgba(21,21,21,.25);background:#fff;font-size:var(--rx-btn);font-weight:700;color:#2F5FC4}
/* 칩(읽은 낱말에서 약 고르기) */
.ck-box{margin-top:10px;background:#fff;border-radius:20px;padding:12px 14px}
.ck-h{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:var(--rx-body);font-weight:700}
.ck-h small{display:block;font-size:var(--rx-sub);font-weight:500;color:rgba(21,21,21,.6);margin-top:2px}
.ck-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.ck{display:inline-flex;align-items:center;gap:6px;min-height:var(--rx-btnH);padding:0 14px;border-radius:999px;border:1.5px dashed rgba(21,21,21,.3);background:#fff;font-size:var(--rx-btn);font-weight:700;color:#151515}
.ck b{font-weight:800;color:#2F5FC4;font-size:18px;line-height:1}.ck svg{width:16px;height:16px;color:#F2B43C}
.ck.dict{border-style:solid;border-color:rgba(21,21,21,.16)}
.ck i{font-style:normal;font-size:11.5px;font-weight:700;color:#2F7D5B;background:#E6F2EA;border-radius:999px;padding:2px 7px}
.ck.ck-on{display:inline-flex;flex-direction:row;background:#151515;color:#fff;border-color:#151515}
.ck:disabled{opacity:.4;cursor:default}
.rx-flash{background:#FFF1C9;border-radius:12px}
/* 원본 보기 */
.rx-zoom{position:absolute;inset:0;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:20px;z-index:410}
.rx-zoom .card{background:#fff;border-radius:22px;padding:18px;display:flex;flex-direction:column;gap:12px;width:100%;max-width:420px}
.rx-zoom .strip{font-family:ui-monospace,Menlo,Consolas,monospace;background:#F4F3EF;border-radius:10px;padding:14px;font-size:var(--rx-body);overflow-x:auto;white-space:nowrap}
.rx-zoom mark{background:#F2B43C;border-radius:3px;padding:0 2px}
/* 돌봄 카드 쪽: 새 약 띠·꼬리표·방금 넣은 줄 */
#app .rx-ban{display:flex;align-items:center;gap:10px;margin:6px 0 8px;padding:10px 12px;border-radius:14px;background:#FFF1C9;font-size:14px;font-weight:600;color:#151515;line-height:1.4}
#app .rx-ban b{font-weight:800}#app .rx-ban button{margin-left:auto;flex:none;border:0;height:36px;padding:0 12px;border-radius:10px;background:#151515;color:#fff;font:700 13px var(--fb);cursor:pointer}
#app .rx-new{display:inline-block;margin-left:6px;font:700 11.5px var(--fb);font-style:normal;color:#F2B43C;background:#151515;border-radius:999px;padding:2px 7px;vertical-align:2px;white-space:nowrap}
#app .z-panel .li.rx-fresh{background:#FFF1C9;border-radius:12px;transition:background 1s}
#app .z-ticket.rx-fresh{outline:4px solid #F2B43C;outline-offset:2px}
.rx-tst{position:absolute;left:20px;right:20px;bottom:calc(96px + env(safe-area-inset-bottom));pointer-events:auto}
.rx-tst .toast{position:static;display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:left;overflow:hidden;animation:rxFade .25s ease both}
.rx-tst .toast.leaving{animation:rxFadeOut .4s ease both}
.rx-tbar{position:absolute;left:0;bottom:0;height:3px;background:#F2B43C;animation:rxBar 5s linear both}
@keyframes rxBar{from{width:100%}to{width:0}}
@media (prefers-reduced-motion:reduce){#rxLayer *,#rxLayer *::before,#rxLayer *::after{animation:none!important;transition:none!important}}`;
  const CSS_AI = `
.jk-r{padding:12px 0;border-top:1.5px solid rgba(21,21,21,.1)}.rx-chd+.jk-r{border-top:0}
.jk-s{display:flex;align-items:center;width:100%;min-height:48px;padding:6px 8px;border:0;border-radius:10px;background:#fff;box-shadow:0 0 0 1.5px rgba(21,21,21,.14);overflow:hidden}.jk-s canvas{display:block;max-width:100%;max-height:72px;width:auto;height:auto}
.jk-b{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.jk-b button{display:flex;align-items:center;justify-content:center;min-height:50px;border-radius:13px;border:1.5px solid rgba(21,21,21,.18);background:#fff;font-size:var(--rx-item);font-weight:700;color:#151515}.jk-b .on{background:#151515;color:#fff;border-color:#151515}
.ai-cut{display:block;width:100%;max-height:38vh;object-fit:contain;border-radius:12px;background:#fff;box-shadow:0 0 0 1.5px rgba(21,21,21,.14)}
.ai-ck{display:flex;align-items:center;gap:12px;width:100%;min-height:58px;margin-top:10px;padding:8px 14px;border:0;border-radius:16px;background:#fff;text-align:left;font:700 var(--rx-item)/1.35 var(--fb);color:#151515}
.ai-lks{display:flex;justify-content:center;flex-wrap:wrap;gap:4px 18px;margin-top:10px}
.ai-lks button,.ai-lk{border:0;background:none;padding:10px 4px;min-height:44px;font-size:var(--rx-sub);font-weight:700;color:#151515;text-decoration:underline;text-underline-offset:3px}
.ai-lk.w{display:block;margin:2px auto 0;color:#fff}
.ai-w{margin-top:12px;padding:12px 14px 14px;border-radius:14px;background:#FFF4D6;box-shadow:inset 0 0 0 1.5px #F2B43C}.ai-w p{margin:0;font-size:var(--rx-item);font-weight:700;line-height:1.4}
.ai-two{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.ai-two button{min-height:58px;padding:6px;border-radius:14px;border:1.5px solid rgba(21,21,21,.18);background:#fff;font-size:var(--rx-item);font-weight:700;line-height:1.3;color:#151515}.ai-two small{display:block;font-size:var(--rx-sub);font-weight:600;color:rgba(21,21,21,.65)}
.ai-only{margin:6px 0 0;font-size:var(--rx-sub);font-weight:700;color:#7A5410;line-height:1.45}
.ai-sent{position:absolute;left:20px;right:20px;top:calc(env(safe-area-inset-top) + 130px)}.ai-sent p{margin:14px 0 0;text-align:center;color:rgba(255,255,255,.8);font-size:var(--rx-sub);font-weight:600}`;
  const st = document.createElement('style'); st.textContent = CSS + CSS_AI; document.head.appendChild(st);

  /* ── 겹 화면 틀 ── */
  let layer = null, ov = null, tst = null;
  function mount() {
    if (!layer) {
      layer = document.createElement('div'); layer.id = 'rxLayer';
      layer.innerHTML = '<div class="rx-ov"></div><div class="rx-tst" aria-live="polite"></div>';
      document.body.appendChild(layer); ov = layer.firstChild; tst = layer.lastChild;
    }
    place(); return layer;
  }
  function place() {
    const a = document.getElementById('app'); if (!a || !layer) return;
    const r = a.getBoundingClientRect();
    Object.assign(layer.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    layer.classList.toggle('big', a.classList.contains('bigtext'));
  }
  window.addEventListener('resize', () => { if (layer) place(); });
  const isOpen = () => !!L.step;
  function setOpen(on) { const s_ = AS(); if (s_) s_.rx = on ? true : null; ov.style.pointerEvents = on ? 'auto' : 'none'; }

  /* ── 글자 읽기 도구·사전 불러오기 (모두 같은 출처의 동봉 파일. 밖으로 나가는 요청 없음) ── */
  const VP = '/js/vendor/tesseract/';
  /* F(12-01 사용자): 정확한 한글 모델(tessdata_best, 12.5MB). 'fast' 로 바꾸면 빠른 모델(1.7MB) */
  let MODEL = 'best';
  /* ② (12-02): 한글+영문 같이 — mg·ml·숫자 섞인 글자를 더 잘 읽어요(영문은 빠른 모델 4.1MB) */
  let LANGS = 'kor+eng';
  /* 엔진 판은 앱이 직접 골라요: SIMD 되면 simd 판. (relaxedsimd 판은 정확한 모델에서 멈춰서 안 씀) */
  const SIMD = (() => { try { return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); } catch (e) { return false; } })();
  const ENG = { p: null, worker: null, dict: null, kcd: null, ready: false, err: null, prog: 0 };
  function loadScript(src) {
    return new Promise((ok, no) => { if ([...document.scripts].some(s => s.src.endsWith(src))) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('load ' + src)); document.head.appendChild(s); });
  }
  function engine() {
    if (ENG.p) return ENG.p;
    ENG.err = null;
    ENG.p = (async () => {
      await Promise.all([loadScript('/js/rx-parse.js'), loadScript('/js/rx-warp.js'), loadScript(VP + 'tesseract.min.js')]);
      const idx = await fetch('/data/index.json').then(r => r.json()).catch(() => ({ drugs: 'drugs-sample.json', kcd: 'kcd-sample.json' }));
      /* 약 이름 사전(실제 3.5만여 개, 1.8MB)은 바로, 병명 사전(4만여 개, 3.8MB)은 소견서를 읽을 때만 받아요 */
      const dj = await fetch('/data/' + idx.drugs).then(r => r.json());
      ENG.dict = dj.items || []; ENG.kcdFile = idx.kcd;
      ENG.worker = await Tesseract.createWorker(LANGS, 1, {
        workerPath: VP + 'worker.min.js', corePath: VP + 'core/' + (SIMD ? 'tesseract-core-simd-lstm.wasm.js' : 'tesseract-core-lstm.wasm.js'),
        langPath: VP + (MODEL === 'best' ? 'lang-best' : 'lang'), gzip: false, cacheMethod: 'none',
        logger: (m) => { if (m && typeof m.progress === 'number') { ENG.prog = m.progress; ENG.stage = m.status || ''; onProg(); } }
      });
      await ENG.worker.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' });
      ENG.ready = true; onProg(); return ENG;
    })().catch(e => { ENG.err = e; ENG.p = null; onProg(); throw e; });
    return ENG.p;
  }
  /* 읽는 화면 아래 작은 안내(처음 한 번 도구를 받을 때만) */
  function onProg() {
    const n = document.getElementById('rxDl'); if (!n) return;
    n.textContent = ENG.ready ? '' : ENG.err ? '' : (/load|initial/i.test(ENG.stage || '') || !ENG.worker ? '글자 읽는 도구를 받고 있어요' : '');
  }
  const isoAdd = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); const x = new Date(y, m - 1, d + n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const md = (iso) => { const [y, m, d] = iso.split('-').map(Number); return { m, d, w: KDAY[new Date(y, m - 1, d).getDay()] }; };
  const mdTxt = (iso) => { const x = md(iso); return `${x.m}월 ${x.d}일(${x.w})`; };
  function cardMeds() { const s_ = AS(); return ((s_ && s_.card && s_.card.meds) || []).filter(r => r && String(r[0] || '').trim()); }
  /* ── 읽은 결과 → 확인 시트 칸 ── */
  /* 한 번에 먹는 양 (12-27 시안 A, docs/rx-amt): 확인 화면·돌봄 카드·바뀌었나요 질문이 모두 이 글을 써요.
     단위는 종이에 적힌 것 → 약 이름(정·캡슐 = 알) 순서로 정하고, 모르면 짐작하지 않고 '1회 0.5' 로 적어요 */
  const UNIT_KO = { 정: '알', 캡슐: '알', 캅셀: '알', 알: '알', t: '알', c: '알', 포: '포', 매: '장', ml: 'ml', g: 'g' };
  function doseUnit(r) {
    const u = UNIT_KO[String(r.unit || '').toLowerCase()]; if (u) return u;
    for (const n of [r.choice, r.prod, r.name, r.src, r.read]) {
      const t = unitTxt(n).replace(/\([^)]*\)/g, ' '); if (!t.trim()) continue;
      if (/시럽|현탁/.test(t)) return num(r.dose) >= 2.5 ? 'ml' : '';
      if (/(정|캡슐|캅셀)(?=$|[^가-힣])/.test(t)) return '알';
      if (/(액|산|과립|세립|패취|패치|연고|크림|겔|주)(?=$|[^가-힣])/.test(t)) return '';
    }
    return '';
  }
  const amtShort = (n, u) => u ? (n === 0.5 && (u === '알' || u === '포') ? '반 ' + u : n + u) : '1회 ' + n;
  const amtFull = (n, u) => (u ? '한 번에 ' : '') + amtShort(n, u);
  const amtOf = (r) => { if (!okNum('dose', r.dose, r.unit)) return null; const n = num(r.dose), u = doseUnit(r); return { n, u, short: amtShort(n, u), full: amtFull(n, u), hot: n !== 1 && u !== 'ml' && u !== 'g' }; };
  const subRest = (r) => [String(r.freq || '').trim() ? `하루 ${num(r.freq) || r.freq}번` : '', r.usage, String(r.days || '').trim() ? `${num(r.days) || r.days}일` : ''];
  const subOf = (r) => [(amtOf(r) || {}).full].concat(subRest(r)).filter(Boolean).join(' · ');
  /* 화면용: 1알이 아니면 노랗게 */
  function subIn(it) {
    const a = amtOf(it), rest = T(subRest(it).filter(Boolean).join(' · '));
    return [a ? (a.hot ? `<span class="rx-am">${T(a.full)}</span>` : T(a.full)) : '', it.freqHot ? rest.replace(/하루 \d+번/, (x) => `<span class="rx-hot">${x}</span>`) : rest].filter(Boolean).join(' · ');
  }
  const subHTML = (it) => `<span data-sub="${it.id}">${subIn(it)}</span>`;
  function rowToItem(r, id) {
    const fam = cardMeds().map(x => String(x[0]).trim()), P = window.RxParse;
    const m = P.matchName(r.read, fam, ENG.dict, r.conf), it = { id, on: true, read: r.read, dose: r.dose || '', freq: r.freq || '', days: r.days || '', unit: r.unit || '', usage: r.usage || '', box: r.box, choice: null, typing: false, typed: '' };
    it.sub = subOf(it);
    if (!m.sure) {
      it.kind = 'name'; it.cands = m.cands.length ? m.cands.map(c => ({ v: c.note === '카드에 있던 약' ? c.v : P.pretty(c.v), prod: c.prod ? P.pretty(c.prod) : '', note: c.note })) : [];
      it.near = !!m.near;   /* 이름은 또렷한데 카드에 비슷한 약이 있어서 묻는 것 */
      /* 가장 비슷한 약이 함량만 다른 제품이 여럿이면(다이아벡스정 250·500·1000mg) 이름 하나 + mg 고르기. 읽은 숫자가 있으면 미리 골라 둬요 */
      const top = it.cands[0];
      if (top && top.note !== '카드에 있던 약' && P.strengths) {
        const opts = P.strengths(top.v, ENG.dict);
        if (opts.length >= 2) {
          const st = P.stem(top.v), rm = P.pretty(P.mgByDict ? P.mgByDict(r.read, ENG.dict) : r.read).toLowerCase().match(/(\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)*)\s*(mcg|mg)?$/)   /* norm 은 소수점을 지워요(2.5 → 25) */, rn = rm ? rm[1] + (rm[2] || 'mg') : '';
          it.mg = { name: st, opts: opts.slice(0, 6), sel: opts.includes(rn) ? rn : '', num: rm ? rm[1] : '' };
          it.cands = [top].concat(it.cands.slice(1).filter(c => P.stem(c.v) !== st));
        }
      }
      return it;
    }
    it.name = m.existing ? m.value : P.pretty(m.value); it.prod = P.pretty(m.prod || m.value); it.existing = m.existing;
    if (m.existing) { linkRow(it, m.value, r.read); it.name = it.famName; }
    it.kind = m.existing && !badOf(it).length ? 'ok' : 'num';
    return it;
  }
  /* ── 있던 약의 함량·먹는 횟수가 달라졌나 (12-25 시안 A, docs/rx-dose) ──
     예전엔 이름만 같으면 '있던 약'으로 보고 카드에 옛 함량을 조용히 남겼어요. 이제 다르면 사람이 고를 때까지 넣기가 안 눌려요 */
  const STRG = /(\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)*)\s*(mcg|mg|g)(?![a-z])/gi;
  const unitTxt = (n) => String(n || '').replace(/밀리그램|밀리그람|미리그람|㎎/g, 'mg').replace(/마이크로그램|㎍/g, 'mcg');
  /* 이름에 적힌 함량(없으면 ''). 물약 양(ml)은 병 크기라 함량으로 보지 않아요 */
  function strOf(name) {
    const P = window.RxParse, t = unitTxt(name).replace(/\([^)]*\)/g, '').trim(), m = [...(P ? P.mgByDict(t, ENG.dict) : t).matchAll(STRG)].pop();
    if (m) return m[1] + m[2].toLowerCase();
    /* mg 가 안 읽힌 '노바스크정 10': 사전에 그 함량이 있을 때만 */
    const e = t.match(/^(.*[가-힣])\s*(\d+(?:\.\d+)?)$/); return (e && P && P.strengths(e[1], ENG.dict).find(o => parseFloat(o) === parseFloat(e[2]))) || '';
  }
  const strKey = (v) => { const m = String(v).match(/^([\d.\/]+)(mcg|mg|g)$/); return m ? m[1].split('/').map(n => +(parseFloat(n) * (m[2] === 'g' ? 1000 : m[2] === 'mcg' ? 0.001 : 1)).toFixed(4)).join('/') : ''; };
  const plainName = (n) => unitTxt(n).replace(STRG, '').replace(/\s+/g, ' ').trim();
  /* 이 줄이 돌봄 카드의 어느 약인지 적어 둬요. 같은 약이 함량별로 여러 줄이면 함량까지 같은 줄로 */
  function linkRow(it, famName, src) {
    const k = strKey(strOf(src)), pn = plainName(famName), same = k && cardMeds().find(r => plainName(r[0]) === pn && strKey(strOf(r[0])) === k);
    it.famName = String(same ? same[0] : famName).trim(); it.src = src; it.chg = ''; it.chgSel = ''; it.chgUse = false;
  }
  /* 사람이 사전 이름을 골랐는데 카드에 함량만 다른 같은 약이 있으면 새 줄로 겹쳐 넣지 말고 물어봐요 */
  function linkPicked(it) {
    const nm = it.choice, P = window.RxParse, k = nm && strKey(strOf(nm)); if (!k || !P || it.existing) return;
    const rows = cardMeds().filter(r => P.relName(r[0], nm) === 'same' && strOf(r[0]));
    if (rows.length) { linkRow(it, rows[0][0], nm); it.existing = true; }
  }
  /* 이름이 더 긴 다른 제품(코자 ↔ 코자플러스)은 함량 비교를 하지 않아요 */
  function sameProduct(fam, src) { const P = window.RxParse; return P.relName(fam, src) !== 'near' && (P.isCombo(fam) === P.isCombo(src) || !strOf(fam) || !strOf(src)); }
  const cardFreq = (sub) => { const m = String(sub || '').match(/하루\s*(\d+)\s*[번회]/); return m ? +m[1] : 0; };
  /* 카드 글에 적힌 한 번에 먹는 양('한 번에 반 알'·'1회 0.5'·손으로 적은 '2알'). 안 적혀 있거나 여러 가지면 null → 견주지 않아요 */
  const WAS = /\s*·?\s*[^·]*에서 바뀜(?:\s*\([^)]*\))?/g, KO_N = { 반: 0.5, 한: 1, 두: 2, 세: 3, 네: 4 };
  function cardAmt(sub) {
    const t = String(sub || '').replace(WAS, ''), val = (x) => KO_N[x] || parseFloat(x);
    const m = [...t.matchAll(/(?:한\s*번에\s*|1회\s*)?(반|한|두|세|네|\d+(?:\.\d+)?)\s*(알|정|캡슐|포|장|ml)(?![가-힣]*\s*(?:병|통))/gi)], out = m.map(x => ({ n: val(x[1]), u: UNIT_KO[x[2].toLowerCase()] || x[2], text: x[0] }));
    if (!out.length) { const e = t.match(/(?:^|·)\s*(1회\s+(\d+(?:\.\d+)?))\s*(?=$|·)/); if (e) out.push({ n: parseFloat(e[2]), u: '', text: e[1] }); }
    return out.length && out.every(o => o.n === out[0].n && o.u === out[0].u) ? Object.assign(out[0], { short: amtShort(out[0].n, out[0].u) }) : null;
  }
  /* 달라진 것: { s0, s1, opts, d0, d1, f0, f1 } 또는 null */
  function chgOf(it) {
    if (!it.existing || !it.famName || it.removed || !it.on) return null;
    const row = cardMeds().find(r => String(r[0]).trim() === it.famName), P = window.RxParse; if (!row || !P || !sameProduct(it.famName, it.src)) return null;
    const s0 = strOf(it.famName), read = strOf(it.src), out = { row, s0: '', s1: '', opts: null, d0: null, d1: null, f0: 0, f1: 0 };
    if (s0 && read && strKey(read) !== strKey(s0)) {
      /* 사전에 없는 함량이면 잘못 읽었을 수 있어요 → 몇 mg인지 사람이 골라요 */
      const all = P.strengths(P.stem(it.src), ENG.dict), known = !all.length || read.includes('/') || all.some(o => strKey(o) === strKey(read));
      out.s0 = s0; out.s1 = it.chgSel || (known ? read : ''); out.opts = known ? null : all.slice(0, 6);
    }
    const f0 = cardFreq(row[1]), f1 = okNum('freq', it.freq) ? num(it.freq) : 0;
    if (f0 && f1 && f0 !== f1) { out.f0 = f0; out.f1 = f1; }
    const d0 = cardAmt(row[1]), d1 = amtOf(it);
    if (d0 && d1 && (d0.n !== d1.n || (d0.u && d1.u && d0.u !== d1.u))) { out.d0 = d0; out.d1 = d1; }
    return out.s0 || out.d0 || out.f0 ? out : null;
  }
  const chgKey = (c) => [c.s0, c.s1, c.d0 ? c.d0.short + '>' + c.d1.short : '', c.f0, c.f1].join('|');
  /* 아직 안 고른 것만. '그대로'를 고른 뒤 숫자를 고쳐 또 달라지면 다시 물어요 */
  function chgPend(it) { if (it.chg === 'new' || it.chg === 'both') return null; const c = chgOf(it); return c && !(it.chg === 'keep' && it.chgK === chgKey(c)) ? c : null; }
  const newName = (it) => { const v = it.chgS1; return v ? unitTxt(it.famName).replace(STRG, v) : it.famName; };
  /* '둘 다'는 카드 이름이 별명일 수도 있어요: 함량만 바꾼 이름으로 새 줄 */
  function chgPick(it, v) {
    const c = chgPend(it); if (!c || (c.s0 && !c.s1 && v !== 'keep')) return;
    if (v === 'both' && !c.s0) return;
    it.chg = v; it.chgK = chgKey(c); it.chgS0 = c.s0; it.chgS1 = c.s1; it.chgF0 = c.f0; it.chgD0 = c.d0 ? c.d0.short : ''; it.chgUse = v === 'both' || !!c.f0; it.sub = subOf(it);
  }
  const chgFrom = (it) => [it.chgS0, it.chgD0, it.chgF0 ? `하루 ${it.chgF0}번` : ''].filter(Boolean).join(', ');
  /* 바꾼 약의 카드 글: 횟수가 바뀌면 처방전 글로, 아니면 적어 둔 먹는 때는 그대로 두고 한 번에 먹는 양만 처방전대로(안 적혀 있었으면 앞에 붙여요) + 어디서 바뀌었는지 */
  function chgSub(it, old, R) {
    const x = md(R.issued), a = amtOf(it), c0 = cardAmt(old); let base = String(old || '').replace(WAS, '').trim();
    if (base && a) { if (c0) base = base.split(c0.text).join(/^(한\s*번에|1회)/.test(c0.text) ? a.full : a.short); else if (!/알|정|캡슐|포|ml/i.test(base)) base = a.full + ' · ' + base; }
    return [it.chgUse || !base ? subOf(it) : base, `${chgFrom(it)}에서 바뀜 (${R.issuedFound ? `${x.m}월 ${x.d}일 ` : ''}처방전)`].filter(Boolean).join(' · ');
  }
  function chgHTML(it, c) {
    const nm = c.s0 ? plainName(it.famName) : it.famName, f = (n) => `하루 ${n}번`, wait = c.s0 && !c.s1;
    /* 달라진 것들: [무엇, 카드, 처방전]. 하나면 버튼에 그 값을, 여럿이면 '처방전대로' */
    const ch = [c.s0 && ['함량', '이', c.s0, wait ? '?' : c.s1], c.d0 && ['한 번에 먹는 양', '이', c.d0.short, c.d1.short], c.f0 && ['먹는 횟수', '가', f(c.f0), f(c.f1)]].filter(Boolean), both = ch.length > 1;
    const what = ch.map(x => x[0]).join(ch.length > 2 ? ', ' : '과 ') + ch[ch.length - 1][1], box = (k) => `<b>${T(ch[0][k])}</b>${ch.slice(1).map(x => `<small>${T(x[k])}</small>`).join('')}`;
    return `<div class="rx-chd"><span class="rx-tx"><b id="rxCT_${it.id}">${T(nm)} ${what} 바뀌었나요?</b><span class="s">${subHTML(it)}</span></span></div>
      <div class="rx-dz"><div><small>지금 돌봄 카드</small>${box(2)}</div><i aria-hidden="true">→</i><div class="n"><small>이번 처방전</small>${box(3)}</div></div>
      ${c.opts ? `<div class="rx-q2">몇 mg인가요? <span class="dim">읽은 숫자 ${T(strOf(it.src))}</span></div><div class="rx-mg">${c.opts.map(o => `<button class="${it.chgSel === o ? 'on' : ''}" data-act="rx-chgmg" data-id="${it.id}" data-v="${T(o)}" aria-pressed="${it.chgSel === o}">${T(o)}</button>`).join('')}</div>` : ''}
      <div class="rx-big"><button class="p" data-act="rx-chg" data-id="${it.id}" data-v="new" ${wait ? 'disabled' : ''}>${wait ? '함량을 골라 주세요' : both || (c.d0 && !c.d1.u) ? '처방전대로 바꾸기' : T(ch[0][3]) + (c.d0 ? '로 바꾸기' : '으로 바꾸기')}</button><button class="w" data-act="rx-chg" data-id="${it.id}" data-v="keep">${both ? '카드 그대로' : T(ch[0][2]) + ' 그대로'}</button></div>
      <div class="rx-dzf">${c.s0 && !wait ? `<button class="rx-link" data-act="rx-chg" data-id="${it.id}" data-v="both">둘 다 드세요</button>` : '<span></span>'}${it.box ? `<button class="rx-link" data-act="rx-zoom" data-id="${it.id}">원본에서 보기</button>` : ''}</div>`;
  }
  /* 고른 뒤: 무엇으로 했는지 + 다시 고르기 */
  function chgDoneHTML(it) {
    if (!it.chg) return '';
    const a = chgFrom(it);
    return `<div class="rx-picked">${it.chg === 'new' ? `카드의 ${T(a)}에서 바꿔요` : it.chg === 'both' ? `카드의 ${T(a)}도 그대로 둬요` : `카드의 ${T(a)} 그대로 둬요`}<button class="undo" data-act="rx-chg" data-id="${it.id}" data-v="">다시 고르기</button></div>`;
  }
  /* ── 새 약이 카드의 옛 약을 대신하나 (12-25 시안 B, docs/rx-swap) ──
     코자정 → 코자플러스정처럼 이름이 겹치는 다른 약이 카드에 있으면 물어봐요. 옛 약도 이번 처방전에 있으면 둘 다 드시는 약이라 안 물어요 */
  const relMemo = new Map();
  function relOf(f, n) { const k = f + '|' + n + '|' + !!ENG.dict; if (!relMemo.has(k)) relMemo.set(k, window.RxParse.relOf(f, n, ENG.dict)); return relMemo.get(k); }
  function swapRow(it) {
    if (!it.on || it.removed || it.existing || !window.RxParse) return null;
    const nm = it.kind === 'name' ? it.choice : it.name; if (!nm || String(nm).trim().length < 2 || /약$/.test(String(nm).trim())) return null;
    const others = L.rx ? L.rx.items.filter(o => o !== it && o.on && !o.removed) : [];
    return cardMeds().find(r => { const f = String(r[0]).trim();
      return relOf(f, nm) === 'near' && !others.some(o => (o.existing && (o.famName || o.name) === f) || (o.swap === 'yes' && o.swapOld === f && o.swapK === swapKey(o, f))); }) || null;
  }
  const swapKey = (it, f) => (it.kind === 'name' ? it.choice : it.name) + '|' + f;
  /* 고른 뒤 이름을 고치면 고른 것은 무효 → 다시 물어요 */
  const swapOn = (it) => { if (!it.swap) return ''; const r = swapRow(it); return r && it.swapK === swapKey(it, String(r[0]).trim()) ? it.swap : ''; };
  const swapPend = (it) => swapOn(it) ? null : swapRow(it);
  function swapPick(it, v) {
    if (!v) { if (it.swapCat) { it.cat = ''; it.catText = ''; } it.swap = ''; it.swapCat = false; return; }
    const r = swapPend(it); if (!r) return; const m = r[2] || {};
    it.swap = v; it.swapOld = String(r[0]).trim(); it.swapK = swapKey(it, it.swapOld);
    if (v === 'yes' && !it.cat && m.cat) { it.cat = m.cat; it.catText = m.catText || ''; it.swapCat = true; }   /* 옛 약의 종류를 골라 둬요(바꿀 수 있어요) */
  }
  const twoLine = (n) => { const s = strOf(n), p = plainName(n); return s && p ? `${T(p)}<br>${T(s)}` : T(n); };
  function swapHTML(it, r) {
    const f = String(r[0]).trim();
    return `<div class="rx-chd"><span class="rx-tx"><b id="rxCT_${it.id}">${T(plainName(f) || f)} 대신 드시는 약인가요?</b><span class="s">${subHTML(it)}</span></span></div>
      <div class="rx-dz nm"><div><small>지금 돌봄 카드</small><b>${twoLine(f)}</b></div><i aria-hidden="true">→</i><div class="n"><small>이번 처방전</small><b>${twoLine(dispName(it))}</b></div></div>
      <div class="rx-big"><button class="p" data-act="rx-swap" data-id="${it.id}" data-v="yes">바꾸기</button><button class="w" data-act="rx-swap" data-id="${it.id}" data-v="both">둘 다 드세요</button></div>
      <div class="rx-dzf"><button class="rx-link" data-act="rx-swap" data-id="${it.id}" data-v="unsure">잘 모르겠어요</button>${it.box ? `<button class="rx-link" data-act="rx-zoom" data-id="${it.id}">원본에서 보기</button>` : ''}</div>`;
  }
  function swapDoneHTML(it) {
    const v = swapOn(it); if (!v) return ''; const o = T(it.swapOld);
    return `<div class="rx-picked"><span>${v === 'yes' ? `카드의 ${o}에서 바꿔요` : v === 'both' ? `카드의 ${o}도 그대로 둬요` : `둘 다 카드에 둘게요. ${o}도 드시는지 약국이나 병원에 확인해 주세요`}</span><button class="undo" data-act="rx-swap" data-id="${it.id}" data-v="">다시 고르기</button></div>`;
  }
  function buildRx(parsed, made) {
    const issued = parsed.issued || today();
    const items = made || parsed.rows.slice(0, 20).map((r, i) => rowToItem(r, 'r' + (i + 1)));
    items.forEach(it => { const c = chgOf(it); if (c && c.s1 && items.some(o => o !== it && o.existing && o.famName === it.famName && strKey(strOf(o.src)) === strKey(c.s0))) chgPick(it, 'both'); });
    /* 글자가 깨져 비슷한 약도 못 찾은 줄(12-27 시안 B, docs/rx-junk): 한 곳에 모아 종이 조각을 보고 고르게 해요. AI와 합쳤을 때는 폰만 찾은 줄만 — AI가 약이라고 본 줄은 그대로 물어요.
       고르기 전엔 넣을 약으로 세지 않아요(on=false). jk: '' 아직 · 'yes' 약이에요 · 'no' 아니에요 */
    items.forEach(it => { if (it.kind === 'name' && !(it.cands || []).length && !it.mg && it.read && it.box && (!made || it.ask === 'phone')) { it.junk = true; it.jk = ''; it.on = false; } });
    const R = { issued, issuedFound: !!parsed.issued, refill: items.length > 0, items, chips: parsed.chips || [], n: items.length };
    /* 3번 화면: 약 줄을 못 찾았거나, 목록에 없는 약 같은 낱말이 찾은 줄보다 훨씬 많을 때 */
    const extra = R.chips.filter(c => !chipInList(R, c)).length;
    R.mode = R.chips.length && (!items.length || extra >= items.length + 3) ? 'pick' : 'list';
    return R;
  }
  /* 칩이 이미 목록에 있나(칩으로 넣었거나, 같은 약 줄이 있음) */
  function chipInList(R, c) {
    const P = window.RxParse;
    const cn = dictNear(c.read);
    return R.items.some(it => it.fromChip === c.id || (it.read && P.dJ(it.read, c.read) < 0.3) || (it.name && P.dJ(it.name, c.label) < 0.2)
      || (cn && it.read && dictNear(it.read) === cn) || (it.prod && P.norm(it.prod) === P.norm(c.label)));
  }
  /* 약 이름 사전과 가까운가(칩·줄 고르기용, 결과 기억) */
  const nearMemo = new Map();
  function dictNear(s) {
    const P = window.RxParse; if (!ENG.dict || !s || s.length > 30) return false; const k = P.norm(s); if (nearMemo.has(k)) return nearMemo.get(k);
    const m = P.matchName(s, [], ENG.dict), v = m.sure ? m.value : (m.cands[0] && m.cands[0].d <= 0.22 ? m.cands[0].v : false); nearMemo.set(k, v); return v;
  }
  /* ── 처방전 읽기 묶음: 줄 단위 + B(위치로 줄·칸) + D(숫자 칸 따로) → 약 줄과 칩 ── */
  async function readRx(cv, lines, words, rl, alive, opt) {
    const P = window.RxParse, isDrug = (s) => P.FORM.test(s) || !!dictNear(s);
    const A = P.parseRx(lines);
    /* ① 이름표 줄(‘1회 투여량: 1 …’) 양식이면 줄 단위 결과가 정답에 가까워요 → B(표 칸)는 건너뛰고 ③ 숫자 자리만 다시 읽기 */
    if (A.rows.some(r => r.lab != null)) {
      if (!(opt && opt.noCells)) await readLabelDigits(cv, lines, A.rows, alive);
      const rowsL = A.rows.slice().sort((a, b) => (a.lab != null ? a.lab : 1e9) - (b.lab != null ? b.lab : 1e9));
      return { issued: A.issued, rows: rowsL, chips: makeChips(lines, null) };
    }
    const B = P.parseRxWords(words, { vLines: rl.vLines, isDrug });
    if (B.bands && B.table && B.rows.length && !(opt && opt.noCells)) await readCells(cv, B, alive);
    let rows = B.rows.length >= A.rows.length ? B.rows : A.rows;
    for (const o of (rows === B.rows ? A.rows : B.rows)) if (!rows.some(r => P.dJ(r.read, o.read) < 0.3)) rows = rows.concat([o]);
    /* 종이 위에서 아래 순서로 (줄 단위로 찾은 약은 그 줄 상자로) */
    rows.forEach(r => { if (!r.box) { const l = lines.find(x => String(x.text).includes(String(r.read).split(' ')[0])); if (l) r.box = l.box; } });
    const top = (r) => (r.box ? r.box.y0 : (r.y0 != null ? r.y0 : 1e9)); rows = rows.slice().sort((a, b) => top(a) - top(b));
    return { issued: A.issued, rows, chips: makeChips(B.lines.length ? B.lines : lines, B) };
  }
  /* D. 숫자 칸 따로 읽기: 칸 세로 띠마다 '숫자만' 읽도록 해서 B 줄에 높이로 맞춰 채워요 */
  async function readCells(cv, B, alive) {
    const keys = ['dose', 'freq', 'days'];
    try {
      await ENG.worker.setParameters({ tessedit_char_whitelist: '0123456789./', tessedit_pageseg_mode: '6' });
      for (let i = 0; i < 3; i++) {
        if (alive && !alive()) return;
        const [l, r] = B.bands[i], rect = { left: Math.max(0, Math.round(l + 3)), top: Math.max(0, Math.round(B.table.y0)), width: Math.round(r - l - 6), height: Math.round(Math.min(cv.height, B.table.y1) - Math.max(0, B.table.y0)) };
        if (rect.width < 8 || rect.height < 8 || rect.left + rect.width > cv.width) continue;
        const res = await ENG.worker.recognize(cv, { rectangle: rect }, { blocks: true });
        const ws = []; (res.data.blocks || []).forEach(b => (b.paragraphs || []).forEach(p => (p.lines || []).forEach(ln => (ln.words || []).forEach(w => ws.push({ text: w.text, box: w.bbox })))));
        for (const row of B.rows) {
          const hh = Math.max(14, (row.y1 - row.y0) * 0.9);
          const hit = ws.filter(w => Math.abs((w.box.y0 + w.box.y1) / 2 - row.y) <= hh).map(w => String(w.text).replace(/[^0-9./]/g, '')).join('');
          if (hit && /^\d{1,3}(?:\.\d+)?$|^\d\/\d$/.test(hit) && !(keys[i] === 'dose' && zeroLead(hit) && okNum('dose', row.dose, row.unit))) row[keys[i]] = hit;
        }
      }
    } catch (e) { /* 칸 읽기가 안 되면 B 값 그대로 */ }
    finally { try { await ENG.worker.setParameters({ tessedit_char_whitelist: '', tessedit_pageseg_mode: '6' }); } catch (e) { } }
  }
  /* ③ 숫자 자리만 다시 읽기(12-02): 이름표 줄에서 '1회'·'투여횟수'·'투약일수' 다음 낱말 상자만 '숫자만'으로 한 번 더 */
  async function readLabelDigits(cv, lines, rows, alive) {
    const LABW = { dose: /회$|투[여약]량/, freq: /^[1lI|]일$|횟수/, days: /일수|일분/ };
    try {
      await ENG.worker.setParameters({ tessedit_char_whitelist: '0123456789./', tessedit_pageseg_mode: '8' });
      for (const row of rows) {
        if (row.lab == null || !lines[row.lab]) continue;
        const ws = lines[row.lab].words || [];
        for (const k of ['dose', 'freq', 'days']) {
          if (alive && !alive()) return;
          if (row[k] && okNum(k, row[k], row.unit)) continue;   /* 이미 말이 되는 칸은 다시 안 읽어요(시간 아끼기) */
          const li = ws.findIndex(w => LABW[k].test(String(w.text).replace(/[:：;.]/g, ''))); if (li < 0) continue;
          let v = (k === 'days' && /^[0-9]/.test(ws[li].text)) ? ws[li] : ws.slice(li + 1).find(w => /[0-9lIO|]/.test(w.text) && !/투|횟|일수/.test(w.text));
          if (!v || !v.box) continue;
          const b = v.box, rect = { left: Math.max(0, b.x0 - 4), top: Math.max(0, b.y0 - 4), width: Math.min(cv.width - Math.max(0, b.x0 - 4), b.x1 - b.x0 + 8), height: Math.min(cv.height - Math.max(0, b.y0 - 4), b.y1 - b.y0 + 8) };
          if (rect.width < 4 || rect.height < 4) continue;
          const res = await ENG.worker.recognize(cv, { rectangle: rect });
          const d = String(res.data.text || '').replace(/[^0-9./]/g, '');
          /* 첫 결과가 이미 말이 되면 그대로 둬요(‘15ml’의 ml 이 숫자로 읽혀 150 이 되는 것 막기) — 비었거나 범위 밖일 때만 바꿈 */
          if (d && /^[0-9]{1,3}(?:\.[0-9]+)?$|^[0-9]\/[0-9]$/.test(d) && (!row[k] || !okNum(k, row[k], row.unit)) && okNum(k, d, row.unit)) row[k] = d;
        }
      }
    } catch (e) { /* 다시 읽기가 안 되면 첫 결과 그대로 */ }
    finally { try { await ENG.worker.setParameters({ tessedit_char_whitelist: '', tessedit_pageseg_mode: '6' }); } catch (e) { } }
  }
  /* 칩: 읽은 줄 중 약 같은 낱말(사전에 가깝거나 정·캡슐·mg) — 사람 정보 칸은 빼요 */
  const NOTDRUG = /성명|주민|등록번호|의료기관|요양기관|전화|면허|교부|발행|처방의|서명|약국|보험|주소|생년월일|환자/;
  function makeChips(lines, B) {
    const P = window.RxParse, out = [], seen = new Set();
    for (const L of lines) {
      let left = (B && B.bands && L.r) ? L.r.ws.filter(w => (w.box.x0 + w.box.x1) / 2 < B.bands[0][0]).map(w => w.text).join(' ') : String(L.text || '').replace(/\s+[\d\sOlI|./]+$/, '');
      left = left.replace(/^[^가-힣a-zA-Z]+/, '').replace(/^[A-Za-z]{1,2}[ ]+(?=[가-힣])/, '').replace(/^\d{6,}\s*/, '').trim();
      if (!left || left.length > 30 || !/[가-힣]{2,}/.test(left) || NOTDRUG.test(left)) continue;
      const near = dictNear(left); if (!(P.FORM.test(left) || near)) continue;
      const key = P.norm(near || left); if (seen.has(key)) continue; seen.add(key);
      const cell = (i) => (B && B.bands && L.r) ? L.r.ws.filter(w => { const x = (w.box.x0 + w.box.x1) / 2; return x >= B.bands[i][0] && x < B.bands[i][1] && /\d/.test(w.text); }).map(w => String(w.text).replace(/[^0-9./]/g, '')).join('') : '';
      out.push({ id: 'c' + out.length, read: left, label: P.pretty(near || left), dict: !!near, conf: L.conf, box: L.box, dose: cell(0), freq: cell(1), days: cell(2) });
      if (out.length >= 12) break;
    }
    /* 문장 속에 섞인 약 이름(‘참고: 리피토정 10mg 은 …’)도 낱말 조각으로 */
    for (const L of lines) {
      if (out.length >= 12) break;
      const t = String(L.text || ''); if (NOTDRUG.test(t)) continue;
      for (const seg of P.drugSegs(t)) {
        const near = dictNear(seg), key = P.norm(near || seg); if (seen.has(key)) continue; seen.add(key);
        out.push({ id: 'c' + out.length, read: seg, label: P.pretty(near || seg), dict: !!near, conf: Math.min(L.conf || 0, 70), box: L.box, dose: '', freq: '', days: '' });
        if (out.length >= 12) break;
      }
    }
    return out;
  }
  /* 원문에서 사람 정보 줄은 빼고 담아요(이름·주민번호·주소·전화) */
  function redact(text) {
    return String(text || '').split(/\n/).filter(l => !/성명|환자|주민|등록번호|생년월일|주소|전화|연락처|휴대/.test(l))
      .map(l => l.replace(/\d{6}\s*-\s*\d{1,7}\**/g, '······-·······').replace(/01[016789][-\s]?\d{3,4}[-\s]?\d{4}/g, '···-····-····')).join('\n').trim();
  }
  /* (12-02 시안 1+3+4) 읽은 줄 → 구역별 문장 칩. 줄의 사진 속 위치(box)는 종이 조각을 보여 주고 구역을 맞춰 보는 데만 써요 */
  function buildOp(lines, grid) {
    const p = window.RxParse.parseOp(lines.map(l => l.text).join('\n'), ENG.kcd, today()), q = window.RxParse.opItems(lines, ENG.kcd, today(), grid);
    const items = q.items.map(it => Object.assign(it, { on: it.sec !== 'plan', open: !!(it.flag && it.flag.kind === 'split'), mv: false, words: null }));
    /* 구역 제목을 하나도 못 찾았으면 예전처럼 코드만 병명 칩으로 */
    if (!items.some(i => i.sec === 'dx')) p.codes.forEach((c, i) => { if (!items.some(x => x.code === c.code)) items.unshift({ id: 'k' + i, sec: 'dx', text: c.name, code: c.code, name: c.name, box: null, on: true, open: false, mv: false }); });
    /* 숫자를 못 읽은 ‘<개월 후’가 더 앞에 있으면 뒤 날짜를 대신 고르지 않고 먼저 물어봐요 */
    const lost = (p.lost || []).map((x, i) => { const s = x.line.slice(-14), it = items.find(z => z.box && z.text.includes(s)) || items.find(z => z.box && /[가-힣]{3,}/.test(z.text) && x.line.includes(z.text)); return { id: 'l' + i, u: x.u, dept: x.dept, at: x.at, src: it ? it.id : null }; });
    const visits = p.next.map((n, i) => ({ id: 'n' + i, label: n.label, date: n.date, dept: n.dept, on: i === 0 && !lost.some(l => l.at < n.at) }));
    const O = { issued: p.issued, issuedFound: p.issuedFound, dept: p.dept, items, visits, lost, diag: '', visit: '', note: '', raw: redact(lines.map(l => l.text).join('\n')), n: items.length + visits.length };
    /* 이미 있는 내용은 빼 두어요. 첫 진료 날짜가 이미 있으면 다른 날짜를 대신 고르지 않아요(같은 종이를 찍을 때마다 일정이 늘어서) */
    O.items.forEach(i => { if (i.on && opDup(O, i)) i.on = false; });
    if (visits.some(v => visitDup(O, v))) visits.forEach(v => { v.on = false; });
    opSync(O); return O;
  }
  /* ── 이미 있는 내용 찾기 (12-27 시안 1, docs/rx-op-dup) ──
     글자가 같을 때만 '이미 있어요'. 비슷한 문장(증가 ↔ 감소)을 같은 것으로 보면 중요한 말이 빠져서, 조금이라도 다르면 새 내용으로 둬요 */
  const flat = (s) => String(s || '').replace(/[^가-힣A-Za-z0-9]/g, '').toLowerCase();
  const CODE1 = /[A-Z]\d{2}(?:\.\d{1,2})?/g;
  function haveDx() {   /* 프로필 진단 칸. 프로필이 없으면 간병일지의 '진단:' 부분 */
    const S_ = AS(); if (!S_) return []; if (S_.ptInfo) return String(S_.ptInfo.dx || '').split(/,(?![^(]*\))|\n/);
    return (S_.diary || []).flatMap(d => (String(d.text || '').match(/\[소견서 정리\] 진단: .*?(?= · |\n|$)/g) || []).flatMap(x => x.replace(/^.*?진단: /, '').split(/,(?![^(]*\))/)));
  }
  function opDup(O, it) {
    if (it.sec === 'plan') return false;
    if (it.sec === 'dx') {
      const nm = flat(it.code ? it.name : opText(it).replace(/^[^가-힣]*(?=[가-힣])/, '')); if (!nm) return false;   /* 코드가 깨져 읽히면(‘10.9 기타 …’) 병명 글로 */
      return haveDx().some(p => { const c = p.match(CODE1) || []; return c.length && it.code ? c.includes(it.code) || (!it.code.includes('.') && c.some(x => x.startsWith(it.code + '.'))) : flat(p.replace(/\([^)]*\)\s*$/, '')) === nm; });
    }
    const t = flat(opText(it)); if (t.length < 4) return false;
    return ((AS() || {}).diary || []).some(d => String(d.text || '').split(/[.。\n·]|주의할 점:/).some(x => flat(x) === t) || (t.length >= 10 && flat(d.text).includes(t)));   /* 앞서 다른 줄과 한 문장으로 붙어 읽힌 것도 */
  }
  const deptKey = (s) => flat(s).replace(/재진|진료|외래/g, '');
  const visitDup = (O, v) => ((AS() || {}).tasks || []).some(t => t && t.date === v.date && (t.kind === 'hosp' || t.s === '소견서에서 옮김') && deptKey(t.l) === deptKey(v.dept || O.dept));
  function opDups(O) {
    const d = O.items.filter(i => !i.on && opDup(O, i)), v = O.visits.filter(x => !x.on && visitDup(O, x)), empty = !(O.diag.trim() || O.visit.trim() || O.note.trim());
    const n = d.length + v.length, fresh = O.items.filter(i => i.on).length + O.visits.filter(x => x.on).length;
    /* 모두 이미 있음: 병명·소견이 하나도 빠짐없이 있고, 날짜가 있다면 그중 하나가 이미 할 일에 있을 때 */
    return { n, fresh, all: n > 0 && empty && O.items.filter(i => i.sec !== 'plan').every(i => d.includes(i)) && (v.length > 0 || (!O.visits.length && !(O.lost || []).length)) };
  }
  const opReady = (O) => !!(O.diag.trim() || O.visit.trim() || (O.note.trim() && opDups(O).n));
  const opOkText = (O) => { const d = opDups(O); return d.n && d.fresh && !O.edited ? `새 내용 ${d.fresh}가지 넣기` : '확인했어요, 카드에 넣기'; };
  const OSEC = { dx: ['병명', '#2F5FC4', '병명으로'], note: ['소견', '#3E8A4F', '소견으로'], plan: ['다음 진료', '#C95F93', '다음 진료로'] };
  const opText = (it) => it.words ? it.words.filter(w => w.on).map(w => w.w).join(' ') : it.text;
  /* 칩 → 아래 세 칸. 칩을 누를 때마다 다시 채워요(직접 고친 글은 칩을 다시 누르면 바뀌어요) */
  function opSync(O) {
    O.diag = O.items.filter(i => i.sec === 'dx' && i.on).map(i => i.code ? `${i.name} (${i.code})` : opText(i)).filter(Boolean).join(', ');
    O.note = O.items.filter(i => i.sec !== 'dx' && i.on).map(opText).filter(Boolean).join(' ');
    const v = O.visits.find(x => x.on); const vd = v && (v.dept || O.dept); O.visit = v ? `${mdTxt(v.date)} · ${vd ? vd + ' 재진' : '재진'}` : '';
  }

  /* ── 숫자 검사 (1회 0.25–10, 하루 1–6, 일수 1–180) ── */
  const num = (v) => { const n = parseFloat(String(v).replace(/[^0-9.]/g, '')); return isNaN(n) ? NaN : n; };
  const RANGE = { dose: [0.25, 10], freq: [1, 6], days: [1, 180] };
  /* ④ (12-02) 1회 양은 단위마다 범위가 달라요: 시럽(ml) 0.5~60, 가루(g) 0.1~20, 그 밖(정·캡슐·포) 0.25~10 */
  const DOSE_BY_UNIT = { ml: [0.5, 60], g: [0.1, 20] };
  /* (12-27) 1회량 '05'·'025' 는 점을 놓친 0.5·0.25 일 수 있어요. 5 로 받으면 10배라서, 받지 않고 물어요 */
  const zeroLead = (v) => /^\s*0\d/.test(String(v == null ? '' : v));
  const doseGuess = (it) => { if (!zeroLead(it.dose)) return ''; const g = '0.' + String(it.dose).replace(/\D/g, '').slice(1); return okNum('dose', g, it.unit) ? String(num(g)) : ''; };
  const okNum = (k, v, unit) => { if (k === 'dose' && zeroLead(v)) return false; const n = num(v), r = k === 'dose' && DOSE_BY_UNIT[unit] ? DOSE_BY_UNIT[unit] : RANGE[k]; return n >= r[0] && n <= r[1]; };
  function badOf(it) { return ['dose', 'freq', 'days'].filter(k => !okNum(k, it[k], it.unit)); }
  function warnText(it) {
    const b = badOf(it);
    if (!b.length) return `${amtOf(it).full}, 하루 ${num(it.freq)}번으로 넣을게요.`;
    const k = b[0], v = String(it[k]);
    if (!v.trim()) return '숫자를 못 읽었어요. 원본을 보고 적어 주세요.';
    const g = k === 'dose' ? doseGuess(it) : '';
    if (g) return `1회량이 ${v.trim()}로 읽혔어요. ${g}가 맞나요? 원본과 맞춰 보세요.`;
    return k === 'freq' ? `하루 ${v}번은 흔하지 않아요. 원본과 맞춰 보세요.` : k === 'dose' ? `1회 ${v}은 흔하지 않아요. 원본과 맞춰 보세요.` : `${v}일은 흔하지 않아요. 원본과 맞춰 보세요.`;
  }
  const jkHide = (it) => it.junk && it.jk !== 'yes', jkWait = (R) => R.items.some(i => i.junk && !i.jk);
  function counts() {
    const R = L.rx; let name = 0, nums = 0, chg = 0;
    /* 이름이 흐린 약은 후보를 고르거나 종류만 골라도 풀려요(F-3) · 뺀 약은 세지 않아요 */
    for (const it of R.items) { if (!it.on || it.removed) continue; if (it.kind === 'name' && !it.choice && !it.cat) name++; if (badOf(it).length) nums++; const df = diffKeys(it).length; if (df) chg += df; else if (chgPend(it) || swapPend(it)) chg++; }
    if (jkWait(R)) name++;   /* 모아 묻는 상자는 하나로 세요 */
    return { name: name + chg, nums, pend: name + nums + chg, cnt: R.items.filter(i => i.on && !i.removed).length + (R.refill ? 1 : 0) };
  }

  /* ── 화면: 동의 ── */
  function vConsent() {
    const c1 = L.c1, c2 = L.c2, chk = (on) => `<span class="rx-ck ${on ? 'on' : ''}">${IC.ck}</span>`;
    return `<div class="rx-dim" data-act="rx-close"></div>
    <div class="rx-sheet" role="dialog" aria-modal="true" aria-labelledby="rxT">
      <div class="rx-grab"></div>
      <div class="rx-top"><div><small>처음 한 번만 물어봐요</small><h2 id="rxT">서류를 찍기 전에<br>동의가 필요해요</h2></div>
        <button class="rx-circ" data-act="rx-close" aria-label="닫기" data-focus>${IC.x}</button></div>
      <button class="rx-cbox2" data-act="rx-c1" aria-pressed="${c1}">${chk(c1)}<span><b>개인정보 수집·이용 (필수)</b><span class="s">${ptName()} 님 돌봄 카드에 저장한 내용을 가족과 나누는 데 써요. 파일럿이 끝나면 지워요.</span></span></button>
      <button class="rx-cbox2" data-act="rx-c2" aria-pressed="${c2}">${chk(c2)}<span><b>건강정보 처리 (필수, 별도 동의)</b><span class="s">처방전·소견서의 약, 진단, 진료 일정을 카드에 저장해요. 사진과 읽은 글은 저장하지 않아요.</span></span></button>
      <p class="rx-note">동의는 ${ptName()} 님 본인(또는 법정대리인)께 받아요. 동의하지 않아도 앱의 다른 기능은 그대로 쓸 수 있어요.</p>
      <button class="rx-ok" data-act="rx-consent-ok" ${c1 && c2 && !L.busy ? '' : 'disabled'}>${L.busy ? '동의를 남기는 중이에요…' : '동의하고 시작하기'}</button>
    </div>`;
  }

  /* ── 화면: 촬영 / 모서리 / 읽기 ── */
  const seg = () => `<div class="rx-seg" role="radiogroup" aria-label="서류 종류">
      <button role="radio" aria-checked="${L.type === 'rx'}" data-act="rx-type" data-v="rx">처방전</button>
      <button role="radio" aria-checked="${L.type === 'op'}" data-act="rx-type" data-v="op">소견서</button></div>`;
  const head = (title) => `<div class="sc-head"><button class="sc-x" data-act="rx-close" aria-label="닫기" data-focus>${IC.x}</button><b>${title}</b><span></span></div>`;
  const frame = '<div class="sc-frame"><i class="cn c1"></i><i class="cn c2"></i><i class="cn c3"></i><i class="cn c4"></i><i class="sc-bar"></i></div>';
  function vCam() {
    return `<div class="sc-wrap cam in" role="dialog" aria-modal="true" aria-label="종이를 틀 안에 맞춰 주세요">
      <div class="sc-view"><video id="rxVid" autoplay muted playsinline></video><i class="sc-grain"></i>${frame}</div>
      ${head('종이를 틀 안에 맞춰 주세요')}${seg()}
      <div class="sc-foot"><p class="sc-tip"><b>플래시는 끄고, 종이를 평평하게</b><span id="rxCamTip">${camTip()}</span></p>
        <div class="sc-btns"><label class="rx-alb"><span class="sc-alb">${IC.img}</span>내 사진<input type="file" accept="image/*" id="rxFile" hidden></label>
          <button class="sc-shut" data-act="rx-shoot" aria-label="찍기"><i></i></button><span class="rx-alb" aria-hidden="true"></span></div></div>
    </div>`;
  }
  /* 모서리 화면이 다루는 사진: 보통은 찍은 사진, 'aicrop' 이면 반듯하게 편 사진에서 보낼 약 표 */
  const CR = () => L.step === 'aicrop' ? L.ai : L;
  function cropSize() {
    const W = layer.clientWidth - 40, H = Math.max(200, layer.clientHeight - 380);
    const c = CR(), s = Math.min(W / c.pw, H / c.ph); return { w: Math.round(c.pw * s), h: Math.round(c.ph * s) };
  }
  /* 12-27: 사진 자리를 위아래 글의 '실제' 높이로 정해요. 예전엔 고정 숫자(380px)라 AI 안내 줄이 늘거나 폰 아래 여백·큰 글자일 때 점이 글자 밑으로 들어갔어요.
     점은 사진 끝에 걸치니 손 닿는 크기(반지름 22px)만큼 더 비워요 */
  function fitCrop() {
    const box = document.getElementById('rxCrop'), wrap = box && box.closest('.sc-wrap'); if (!wrap || !CR() || !CR().pw) return;
    const up = wrap.querySelector('.rx-seg') || wrap.querySelector('.sc-head'), ft = wrap.querySelector('.rx-cfoot'), GAP = 28;
    const top = up.offsetTop + up.offsetHeight + GAP, room = Math.max(120, ft.offsetTop - GAP - top), c = CR(), k = Math.min((wrap.clientWidth - 48) / c.pw, room / c.ph), w = Math.round(c.pw * k), h = Math.round(c.ph * k);
    const cb = box.parentElement; cb.style.top = top + 'px'; cb.style.bottom = 'auto'; cb.style.height = room + 'px';
    box.style.width = w + 'px'; box.style.height = h + 'px'; box.querySelector('svg').setAttribute('viewBox', `0 0 ${w} ${h}`); redrawCrop();
  }
  function polyPath(w, h) {
    const P = CR().pts.map(p => [p[0] * w, p[1] * h]);
    return { d: `M-2000 -2000H${w + 2000}V${h + 2000}H-2000Z M${P.map(p => p.join(' ')).join(' L')} Z`, pts: P.map(p => p.join(',')).join(' ') };
  }
  function vCrop() {
    const { w, h } = cropSize(), pp = polyPath(w, h), ai = L.step === 'aicrop', tt = ai ? '약 표만 남겨 주세요' : '모서리를 맞춰 주세요';
    return `<div class="sc-wrap" role="dialog" aria-modal="true" aria-label="${tt}">
      <div class="sc-view"></div>${head(tt)}${ai ? '' : seg()}
      <div class="rx-cbox" style="top:calc(env(safe-area-inset-top) + 126px);bottom:250px">
        <div class="rx-crop" id="rxCrop" style="width:${w}px;height:${h}px"><img src="${CR().photo}" alt="찍은 사진">
          <svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${pp.d}" fill="rgba(0,0,0,.5)" fill-rule="evenodd"/><polygon points="${pp.pts}" fill="none" stroke="#F2B43C" stroke-width="2.5"/></svg>
          ${CR().pts.map((p, i) => `<button class="rx-hdl" data-h="${i}" style="left:${p[0] * 100}%;top:${p[1] * 100}%" aria-label="모서리 ${i + 1} 옮기기 (방향키로도 옮길 수 있어요)"></button>`).join('')}
        </div></div>
      <div class="rx-cfoot">${ai ? `<p class="sc-tip"><b>노란 틀 안에 약이 모두 있나요?</b>이름과 주민번호는 틀 밖으로 빼 주세요</p>
        <span class="rx-lock">${IC.lock}노란 틀 안쪽만 AI에 보내요</span>
        <div class="rx-two"><button class="r" data-act="rx-ai-cropok">다 맞췄어요</button></div>` : `<p class="sc-tip"><b>노란 점 4개를 종이 모서리로 끌어 주세요</b>흐리면 다시 찍기 — 플래시 끄고, 종이를 평평하게</p>
        <span id="rxAiLine">${aiLine()}</span>
        <div class="rx-two"><button class="l" data-act="rx-retake">다시 찍기</button><button class="r" data-act="rx-read">이대로 읽기</button></div>`}</div>
    </div>`;
  }
  function vRead() {
    const steps = ['사진 반듯하게 펴기', '글자 읽기', L.type === 'rx' ? '약 이름 찾기' : '병명·날짜 찾기', '칸에 나눠 담기'];
    return `<div class="sc-wrap read" role="dialog" aria-modal="true" aria-label="이 폰에서 읽고 있어요" id="rxReadWrap">
      <div class="sc-view">${L.photo ? `<img class="rx-still" src="${L.photo}" alt="">` : ''}<i class="sc-grain"></i>${frame}</div>
      ${head('이 폰에서 읽고 있어요')}
      <div class="sc-foot"><div class="rx-steps" id="rxSteps" aria-live="polite">${steps.map((t, i) => `<div class="${i === 0 ? 'on' : ''}"><i>${IC.ck}</i>${t}</div>`).join('')}
        <p id="rxDl" style="margin:0;padding-left:32px;font-size:var(--rx-sub);color:rgba(255,255,255,.7);min-height:1.4em"></p></div></div>
    </div>`;
  }
  /* 읽는 단계: 화면을 다시 그리지 않고 표시만 바꿔요 */
  function setReadStep(n) {
    const box = document.getElementById('rxSteps'); if (!box) return;
    [...box.children].forEach((d, i) => { d.className = i < n ? 'done' : i === n ? 'on' : ''; });
  }

  /* ── 화면: 처방전 확인 시트 ── */
  function legendHTML() {
    const c = counts();
    return c.pend ? `${c.name ? `<span><i style="background:#F2B43C"></i>골라 주세요 ${c.name}</span>` : ''}${c.nums ? `<span><i style="background:#C24A2C"></i>숫자 확인 ${c.nums}</span>` : ''}`
      : `<span class="done">${IC.ck} 확인할 칸을 모두 봤어요</span>`;
  }
  const okText = () => { const c = counts(); if (!L.rx.items.some(i => i.on && !i.removed)) return '약을 골라 주세요'; return c.pend ? `${c.pend}가지를 확인하면 넣을 수 있어요` : `확인했어요, ${c.cnt}가지 넣기`; };
  function rowOk(it) {
    return `<button class="rx-row" data-act="rx-tog" data-id="${it.id}" aria-pressed="${it.on}"><span class="rx-ck ${it.on ? 'on' : ''}">${IC.ck}</span>
      <span class="rx-tx" style="flex:1;min-width:0"><b>${T(it.name)}</b><span class="s">${[it.prod && it.prod !== it.name ? T(it.prod) : '', T(it.sub)].filter(Boolean).join(' · ')}</span></span><i class="rx-tag">있던 약</i></button>`;
  }
  /* 직접 쓰기: 두 글자부터 사전에서 찾기(최대 4개) */
  function dictSearch(q) {
    const P = window.RxParse; if (!P || !ENG.dict) return [];
    const n = P.norm(q), out = []; if (n.length < 2) return out;
    for (const it of ENG.dict) { if (P.norm(it[0]).includes(n)) { out.push(P.pretty(it[0])); if (out.length >= 4) break; } }
    return out;
  }
  const suggHTML = (it, q) => `<div class="rx-sugg">${dictSearch(q).map(d => `<button data-act="rx-pick" data-id="${it.id}" data-v="${T(d)}">${T(d)}</button>`).join('') || '<span>사전에 없어요. 쓴 그대로 넣을게요.</span>'}</div>`;
  const guessHTML = (it) => { const g = doseGuess(it); return g ? `<button class="rx-cand" data-act="rx-dosefix" data-id="${it.id}" data-v="${g}">네, ${T(amtFull(num(g), doseUnit(Object.assign({}, it, { dose: g }))))}(${g})이에요</button>` : ''; };
  function numsHTML(it) {
    const b = badOf(it), lab = (k, t, mode) => `<label class="${b.includes(k) ? 'bad' : ''}">${t}<input data-num="${k}" data-id="${it.id}" value="${T(it[k])}" ${mode ? 'inputmode="decimal"' : ''} aria-invalid="${b.includes(k)}" aria-describedby="rxW_${it.id}"></label>`;
    return `<div class="rx-nums">${lab('dose', it.unit ? `1회 (${T(it.unit)})` : '1회', 0)}${lab('freq', '하루 (번)', 1)}${lab('days', '일수', 1)}</div>
      <p class="rx-warn ${b.length ? '' : 'ok'}" id="rxW_${it.id}">${T(warnText(it))}</p><div id="rxG_${it.id}">${guessHTML(it)}</div>`;
  }
  function rowName(it) {
    const ok = !!it.choice, top = it.cands[0] || { v: '', prod: '', note: '' }, rest = it.cands.slice(1, 3);
    const q = it.typed.replace(/\s/g, '');
    const sugg = it.typing && q.length >= 2 ? suggHTML(it, q) : '';
    const typed = it.typing ? `<div class="rx-typein"><input id="rxTypeIn" data-id="${it.id}" value="${T(it.typed)}" placeholder="약 이름을 두 글자 이상 써 주세요" aria-label="약 이름 직접 쓰기" autocomplete="off"><div id="rxSugg">${sugg}</div></div>` : '';
    return `<div class="rx-flag ${ok ? 'ok' : ''}">
      <div class="h"><span class="q">${ok ? IC.ck : '?'}</span><span><b>${ok ? T(it.choice) + '(으)로 넣을게요' : it.read ? '약 이름이 흐려요. 어느 약인가요?' : '약 이름을 써 주세요'}</b>${it.read ? `<small>읽은 글: <span class="rx-mono">${T(it.read)}</span></small>` : ''}</span></div>
      <div role="group" aria-label="${ptName()} 님 약 목록에서 고르기" style="display:flex;flex-direction:column;gap:6px">
        ${top.v ? `<button class="rx-cand ${it.choice === top.v ? 'on' : ''}" data-act="rx-pick" data-id="${it.id}" data-v="${T(top.v)}" aria-pressed="${it.choice === top.v}"><span>${T(top.v)}<small>${[top.prod && top.prod !== top.v ? T(top.prod) : '', T(top.note)].filter(Boolean).join(' · ')}</small></span>${it.choice === top.v ? IC.ck : ''}</button>` : ''}
        <div class="rx-cands2">${rest.map(c => `<button class="rx-cand ${it.choice === c.v ? 'on' : ''}" data-act="rx-pick" data-id="${it.id}" data-v="${T(c.v)}" aria-pressed="${it.choice === c.v}">${T(c.v)}</button>`).join('')}
          <button class="rx-cand ${it.typing ? 'on' : ''}" data-act="rx-typeon" data-id="${it.id}" aria-expanded="${it.typing}">직접 쓰기</button></div>
        ${typed}
      </div>
      <div class="ft"><small>${T(it.sub)}</small>${it.box ? `<button class="rx-link" data-act="rx-zoom" data-id="${it.id}">원본에서 보기</button>` : ''}</div>
      ${badOf(it).length ? `<div class="rx-num" style="padding:0">${numsHTML(it)}</div>` : ''}
    </div>`;
  }
  function rowNum(it) {
    return `<div class="rx-num ${it.on ? '' : 'off'}">
      <div class="hd"><button class="rx-ck ${it.on ? 'on' : ''}" data-act="rx-tog" data-id="${it.id}" aria-pressed="${it.on}" aria-label="${T(it.name)} 넣기">${IC.ck}</button>
        <span class="rx-tx" style="flex:1;min-width:0"><b>${T(it.name)}</b><span class="s">${[it.prod && it.prod !== it.name ? T(it.prod) : '', T(it.sub)].filter(Boolean).join(' · ')}</span></span><i class="rx-tag ${it.existing ? '' : 'new'}">${it.existing ? '있던 약' : '새 약'}</i></div>
      ${numsHTML(it)}
    </div>`;
  }
  /* ── 칩(읽은 낱말에서 약 고르기) — 12-01 시안 1번(목록 아래)+3번(골라 주세요 화면) ── */
  function chipsHTML(R) {
    return `<div class="ck-chips">${R.chips.map(c => {
      const mine = R.items.some(it => it.fromChip === c.id), inl = !mine && chipInList(R, c);
      return `<button class="ck ${c.dict ? 'dict' : ''} ${mine ? 'ck-on' : ''}" data-act="rx-chip-add" data-id="${c.id}" aria-pressed="${mine}" ${inl ? 'disabled' : ''}>${mine ? IC.ck : '<b aria-hidden="true">＋</b>'}${T(c.label)}${c.dict ? ' <i>사전</i>' : ''}</button>`;
    }).join('')}</div><div style="margin-top:8px"><button class="rx-link" data-act="rx-chip-type">직접 쓰기</button></div>`;
  }
  /* ── F-3 큰 카드 (12-02 사용자 선택): 약마다 카드 · 종류 칩 늘 보임 · 큰 ‘고치기’ ‘빼기’ · 고치기 = 그 카드를 펼쳐서 ──
     종류는 사람이 고르는 것(앱이 자동으로 정하지 않음), 안 골라도 넣을 수 있어요 */
  const CATS = ['혈압', '당뇨', '치매', '영양제', '고지혈', '기타'];
  const CATC = { 혈압: '#C24A2C', 당뇨: '#2F5FC4', 치매: '#6B66A6', 영양제: '#3E8A4F', 고지혈: '#9A7B2F', 기타: '#6E6A63' };
  const catName = (it) => it.cat === '기타' ? (String(it.catText || '').trim() || '기타 약') : it.cat + '약';
  const dispName = (it) => it.chg === 'new' || it.chg === 'both' ? newName(it) : it.chg === 'keep' ? it.famName : it.kind === 'name' ? (it.choice || (it.cat ? catName(it) : '')) : it.name;
  const unresolved = (it) => it.kind === 'name' && !it.choice && !it.cat;
  function catChips(it, label) {
    return `<div class="rx-klab">${label}</div><div class="rx-kc">${CATS.map(c => `<button class="${it.cat === c ? 'on' : ''}" data-act="rx-cat" data-id="${it.id}" data-v="${c}" aria-pressed="${it.cat === c}" style="${it.cat === c ? 'background:' + CATC[c] : ''}">${c}</button>`).join('')}</div>
      ${it.cat === '기타' ? `<div class="rx-kf"><input data-edit="cattext" data-id="${it.id}" value="${T(it.catText || '')}" placeholder="약 이름이나 종류를 써 주세요" aria-label="기타 종류 쓰기"></div>` : ''}`;
  }
  /* 읽은 글과 다른 글자를 노랗게(최장 공통 부분열). 읽을 때 잘 빠지는 ‘정’·‘mg’는 다른 글자로 치지 않아요 */
  function hlDiff(read, cand) {
    let r = String(read || '').replace(/\s/g, ''); if (!/정|캡슐|시럽/.test(r)) r = r.replace(/^([가-힣]+)/, '$1정'); if (/[0-9]$/.test(r)) r += 'mg';
    const a = [...r], b = [...String(cand || '')], m = a.length, n = b.length, D = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) D[i][j] = a[i] === b[j] ? D[i + 1][j + 1] + 1 : Math.max(D[i + 1][j], D[i][j + 1]);
    let i = 0, j = 0, out = '';
    while (j < n) { if (i < m && a[i] === b[j]) { out += T(b[j]); i++; j++; } else if (i < m && D[i + 1][j] >= D[i][j + 1]) i++; else { out += b[j] === ' ' ? ' ' : `<mark>${T(b[j])}</mark>`; j++; } }
    return `<span>${out}</span>`;
  }
  const FAMN = '카드에 있던 약';
  /* 흐린 이름 후보(2안+3안): 가장 비슷한 1개 큰 줄 + 맞아요 · 함량만 다르면 mg 고르기 · 나머지 칩 · 직접 쓰기 */
  function candHTML(it) {
    const top = it.cands[0], rest = it.cands.slice(1, 4), fam = top.note === FAMN, g = it.mg;
    const hl = (c) => c.note === FAMN ? `<span>${T(c.v)}</span><em>${FAMN}</em>` : hlDiff(it.read, c.v);
    const marked = (!fam && hlDiff(it.read, g ? g.name : top.v).includes('<mark>')) || rest.some(c => c.note !== FAMN && hlDiff(it.read, c.v).includes('<mark>'));
    let h = marked ? '<div class="rx-q2 dim" style="margin-bottom:0">노란 글자가 읽은 글과 달라요</div>' : '';
    if (g) {
      const v = g.sel ? g.name + ' ' + g.sel : '';
      h += `<div class="rx-best col"><span class="t"><small>가장 비슷한 약 · 함량이 여러 가지예요</small><b>${hlDiff(it.read, g.name)}</b></span>
        <div class="rx-q2">몇 mg인가요?${g.num ? ` <span class="dim">읽은 숫자 ${T(g.num)}</span>` : ''}</div>
        <div class="rx-mg">${g.opts.map(o => `<button class="${g.sel === o ? 'on' : ''}" data-act="rx-mg" data-id="${it.id}" data-v="${T(o)}" aria-pressed="${g.sel === o}">${T(o)}</button>`).join('')}</div>
        <button class="y wide" data-act="rx-pick" data-id="${it.id}" data-v="${T(v)}" ${v ? '' : 'disabled'}>${v ? T(v) + ' 맞아요' : '몇 mg인지 골라 주세요'}</button></div>`;
    } else {
      h += `<div class="rx-best"><span class="t"><small>${fam ? FAMN + (top.prod && top.prod !== top.v ? ' · ' + T(top.prod) : '') : top.note && top.ai ? T(top.note) : '가장 비슷한 약'}</small><b>${fam ? T(top.v) : hlDiff(it.read, top.v)}</b></span>
        <button class="y" data-act="rx-pick" data-id="${it.id}" data-v="${T(top.v)}"${fam ? ' data-fam="1"' : ''}>맞아요</button></div>`;
    }
    h += rest.length ? `<div class="rx-q2">아니면 이 중에 있나요?</div><div class="rx-cc">${rest.map(c => `<button data-act="rx-pick" data-id="${it.id}" data-v="${T(c.v)}"${c.note === FAMN ? ' data-fam="1"' : ''}>${hl(c)}</button>`).join('')}<button class="no" data-act="rx-edit" data-id="${it.id}">직접 쓰기</button></div>`
      : `<div class="rx-cc" style="margin-top:10px"><button class="no" data-act="rx-edit" data-id="${it.id}">다른 약이에요 · 직접 쓰기</button></div>`;
    return h;
  }
  /* 후보를 고른 뒤: 읽은 글 + 다른 약이에요(되돌리기), 함량 약이면 mg 바꾸기 */
  const pickedHTML = (it) => `<div class="rx-picked">읽은 글 <span class="rx-mono">${T(it.read)}</span><button class="undo" data-act="rx-unpick" data-id="${it.id}">다른 약이에요</button></div>`
    + (it.mg && it.choice.startsWith(it.mg.name + ' ') ? `<div class="rx-q2 dim">mg 바꾸기</div><div class="rx-mg">${it.mg.opts.map(o => { const on = it.choice === it.mg.name + ' ' + o; return `<button class="${on ? 'on' : ''}" data-act="rx-mgset" data-id="${it.id}" data-v="${T(o)}" aria-pressed="${on}">${T(o)}</button>`; }).join('')}</div>` : '');
  /* ── 먹는 때 칩 (12-02 사용자 선택 2안+3안, docs/rx-usage): 카드에 늘 보임 · 시간 여러 개 · 식전/식중/식후 하나 ·
     고른 시간 개수 = 하루 횟수(하루 횟수를 직접 고치면 그 숫자가 우선) · 저장은 지금처럼 글(‘아침·저녁 식후’) ── */
  const TIMES = ['아침', '점심', '저녁', '자기 전'], MEALS = ['식전', '식중', '식후'];
  const TIME_RE = [/아침|조식/, /점심|중식/, /저녁|석식/, /자기\s*전|취침/];
  function ensureUse(it) {
    if (it.times) return;
    const u = String(it.usage || '');
    it.times = TIMES.filter((t, i) => TIME_RE[i].test(u));
    it.meal = /식전/.test(u) ? '식전' : /식중|식사\s*중/.test(u) ? '식중' : /식후/.test(u) ? '식후' : '';
    it.useRx = !!it.times.length;   /* 처방전 용법에서 골라 둠 */
    it.freq0 = it.freq;
  }
  /* 있던 약은 돌봄 카드의 먹는 때를 그대로 둬요(넣을 때 종류만 더해요) → 칩 안 보임 */
  const isOld = (it) => (it.kind === 'ok' || it.existing) && it.chg !== 'both';
  const useOn = (it) => !isOld(it) || (it.chg === 'new' && it.chgUse);   /* 횟수를 바꾸기로 했으면 먹는 때도 다시 골라요 */
  const bedOnly = (it) => it.times.length === 1 && it.times[0] === '자기 전';
  const useText = (it) => [it.times.join('·'), bedOnly(it) ? '' : it.meal].filter(Boolean).join(' ');
  function syncFreq(it) {
    if (it.freqManual) return;
    if (it.times.length) { it.freq = String(it.times.length); it.freqHot = String(num(it.freq0) || '') !== it.freq; }
    else { it.freq = it.freq0; it.freqHot = false; }
  }
  /* 처방전엔 하루 N번인데 시간을 하나도 안 골랐을 때(막지는 않고 알려만 줘요) */
  const useWarn = (it) => { if (it.removed || !useOn(it)) return false; ensureUse(it); const n = num(it.freq); return !it.times.length && n >= 2 && n <= 4 && !it.freqManual; };
  function usageHTML(it) {
    ensureUse(it);
    const bed = bedOnly(it), n = num(it.freq);
    const hint = bed ? '<p class="rx-uh">자기 전에 먹는 약은 식전·식중·식후를 안 골라도 돼요</p>'
      : it.freqHot ? `<p class="rx-uh">시간 ${it.times.length}개를 골라서 <b>하루 ${it.times.length}번</b>으로 맞췄어요</p>`
      : it.useRx ? '<p class="rx-uh">처방전에서 읽은 대로 골라 뒀어요</p>'
      : useWarn(it) ? `<p class="rx-uh warn">처방전에 하루 ${n}번이에요. 먹는 시간을 ${n}개 골라 주세요(안 골라도 넣을 수 있어요)</p>` : '';
    return `<div class="rx-klab rx-ulab">먹는 때 <small>시간은 여러 개 · 식전·식중·식후는 하나</small></div>
      <div class="rx-uc rx-uc4" role="group" aria-label="먹는 시간, 여러 개 고를 수 있어요">${TIMES.map(t => { const on = it.times.includes(t); return `<button class="${on ? 'on' : ''}" data-act="rx-time" data-id="${it.id}" data-v="${t}" aria-pressed="${on}">${on ? IC.ck : ''}${t}</button>`; }).join('')}</div>
      <div class="rx-uc rx-uc3 ${bed ? 'dim' : ''}" role="group" aria-label="식전·식중·식후 중 하나">${MEALS.map(m => { const on = it.meal === m; return `<button class="${on ? 'on' : ''}" data-act="rx-meal" data-id="${it.id}" data-v="${m}" aria-pressed="${on}">${m}</button>`; }).join('')}</div>${hint}`;
  }
  function itemCard(it) {
    if (it.removed) return `<div class="rx-gone"><span>${T(dispName(it) || it.read || '약')}을(를) 뺐어요</span><button data-act="rx-restore" data-id="${it.id}">되돌리기</button></div>`;
    const df = diffKeys(it); if (df.length && !it.open && !unresolved(it)) return `<div class="rx-card flag ${it.flash ? 'fresh' : ''}" id="rxCard_${it.id}"><div class="rx-chd"><span class="rx-tx"><b id="rxCT_${it.id}">${T(dispName(it))}</b><span class="s">${T(it.usage || '')}</span></span></div>${diffHTML(it, df)}${it.box ? `<div style="text-align:right;margin-top:4px"><button class="rx-link" data-act="rx-zoom" data-id="${it.id}">원본에서 보기</button></div>` : ''}</div>`;
    const ch = chgPend(it), nums_ = badOf(it).length ? `<div class="rx-num" style="padding:10px 0 0">${numsHTML(it)}</div>` : '';
    if (ch && !it.open) return `<div class="rx-card flag ${it.flash ? 'fresh' : ''}" id="rxCard_${it.id}">${chgHTML(it, ch)}${nums_}</div>`;
    const sw = swapPend(it);
    if (sw && !it.open) return `<div class="rx-card flag ${it.flash ? 'fresh' : ''}" id="rxCard_${it.id}">${swapHTML(it, sw)}${nums_}</div>`;
    const un = unresolved(it), nm = dispName(it);
    const tag = un ? '' : it.chg === 'new' || swapOn(it) === 'yes' ? '<i class="rx-tag chg">바뀐 약</i>' : `<i class="rx-tag ${isOld(it) ? '' : 'new'}">${isOld(it) ? '있던 약' : '새 약'}</i>`;
    const sub = un ? (it.junk ? '숫자도 종이와 같은지 봐 주세요' : it.read ? `읽은 글: <span class="rx-mono">${T(it.read)}</span>` : '사진에서 못 찾은 약을 직접 넣어요')
      : [!it.chg && it.prod && it.prod !== nm ? T(it.prod) : '', subHTML(it)].filter(Boolean).join(' · ');
    const title = un ? (it.junk ? '종이를 보고 약 이름을 써 주세요' : it.ask === 'phone' ? '폰만 찾은 줄이에요. 처방전에 있는 약인가요?' : it.ask === 'diff' ? 'AI와 폰이 다르게 읽었어요. 어떤 약인가요?' : it.near ? '카드에 비슷한 약이 있어요. 어떤 약인가요?' : it.read ? '약 이름이 흐려요. 어떤 약인가요?' : '약 이름을 써 주세요') : T(nm);
    let body = '';
    if (it.open) {
      body = `${it.junk ? `<button class="jk-s" style="margin-top:10px" data-act="rx-zoom" data-id="${it.id}" data-jk="${it.id}" aria-label="종이에서 이 줄 크게 보기"></button>` : ''}<div class="rx-kf"><label>약 이름<input data-edit="name" data-id="${it.id}" value="${T(nm || '')}" placeholder="약 이름 (몰라도 돼요)" autocomplete="off"></label></div>
        ${catChips(it, '종류')}
        <div class="rx-num" style="padding:10px 0 0">${numsHTML(it)}</div>
        ${useOn(it) ? usageHTML(it) : ""}
        <div class="rx-big"><button class="c" data-act="rx-edit" data-id="${it.id}">접기</button><button class="r" data-act="rx-del" data-id="${it.id}">이 약 빼기</button></div>`;
    } else {
      body += chgDoneHTML(it) + swapDoneHTML(it);
      if (it.aiOnly) body += '<p class="ai-only">AI만 찾은 약이에요. 처방전과 같은지 봐 주세요</p>';
      if (df.length) body += diffHTML(it, df);
      if (un && it.cands && it.cands.length) body += candHTML(it);
      if (!un && !it.chg && it.kind === 'name' && it.choice && it.read) body += pickedHTML(it);
      body += catChips(it, un ? '종류만 골라도 돼요' : '종류');
      if (useOn(it)) body += usageHTML(it);
      if (badOf(it).length) body += `<div class="rx-num" style="padding:10px 0 0">${numsHTML(it)}</div>`;
      if (un && it.box) body += `<div style="text-align:right;margin-top:4px"><button class="rx-link" data-act="rx-zoom" data-id="${it.id}">원본에서 보기</button></div>`;
      body += `<div class="rx-big"><button class="c" data-act="rx-edit" data-id="${it.id}">고치기</button><button class="r" data-act="rx-del" data-id="${it.id}">빼기</button></div>`;
    }
    return `<div class="rx-card ${un || useWarn(it) ? 'flag' : ''} ${it.open ? 'open' : ''} ${it.flash ? 'fresh' : ''}" id="rxCard_${it.id}">
      <div class="rx-chd"><span class="rx-tx"><b id="rxCT_${it.id}">${title}</b><span class="s">${sub}</span></span>${tag}</div>${body}</div>`;
  }
  /* C-2 맨 위 종류 요약: 전체 N · 종류별 · 종류 안 고름 — 누르면 그 종류만 */
  function sumHTML(R) {
    const live = R.items.filter(i => !i.removed && !jkHide(i)), by = {}; live.forEach(i => { const k = i.cat || '_none'; by[k] = (by[k] || 0) + 1; });
    const f = R.filter || '', btn = (k, label, n, col) => `<button class="${f === k ? 'on' : ''}" data-act="rx-filter" data-v="${k}" style="${f === k ? 'background:' + (col || '#151515') + ';color:#fff;border-color:transparent' : col ? 'color:' + col : ''}">${label} ${n}</button>`;
    return `<div class="rx-sum">${btn('', '전체', live.length)}${CATS.filter(c => by[c]).map(c => btn(c, c, by[c], CATC[c])).join('')}${by._none ? btn('_none', '종류 안 고름', by._none, '#8a857c') : ''}</div>`;
  }
  /* 알아볼 수 없는 줄 모음 */
  function junkHTML(R) {
    const J = R.items.filter(jkHide), wait = J.some(i => !i.jk); if (!J.length || (R.filter && R.filter !== '_none')) return '';
    if (!wait && !R.jkOpen) return `<div class="rx-gone"><span>약이 아닌 줄 ${J.length}개를 뺐어요</span><button data-act="rx-jkopen">다시 보기</button></div>`;
    return `<div class="rx-card ${wait ? 'flag' : ''}" id="rxJunk"><div class="rx-chd"><span class="rx-tx"><b>${J.length > 1 ? '이 줄들에' : '이 줄에'} 약이 있나요?</b><span class="s">글자를 알아볼 수 없어서 종이 그대로 보여 드려요</span></span></div>
      ${J.map(i => `<div class="jk-r"><button class="jk-s" data-act="rx-zoom" data-id="${i.id}" data-jk="${i.id}" aria-label="종이에서 이 줄 크게 보기"></button>
        <div class="jk-b"><button data-act="rx-jk" data-id="${i.id}" data-v="yes">약이에요</button><button class="${i.jk === 'no' ? 'on' : ''}" data-act="rx-jk" data-id="${i.id}" data-v="no" aria-pressed="${i.jk === 'no'}">아니에요</button></div></div>`).join('')}</div>`;
  }
  const shown = (R) => R.items.filter(i => !jkHide(i)).filter(i => !R.filter || (R.filter === '_none' ? !i.cat : i.cat === R.filter));
  const itemRow = (it) => itemCard(it);
  const cardsHTML = (R) => `${shown(R).map(itemCard).join('')}${junkHTML(R)}${R.filter ? '<p class="rx-note" style="margin-top:4px">‘전체’를 누르면 모두 보여요</p>' : ''}<button class="rx-addm" data-act="rx-add-item">＋ 약 추가</button>`;
  const onCount = () => L.rx.items.filter(i => i.on).length;
  function vPickBody() {
    const R = L.rx, x = md(R.issued), md_ = maxDays(), refill = isoAdd(R.issued, md_ || 28), n = R.items.length;
    return `<div class="rx-grab"></div>
      <div class="rx-top"><div><small>처방전에서 읽었어요${R.issuedFound ? ` · ${x.m}월 ${x.d}일` : ''}</small><h2 id="rxT">약을 골라 주세요</h2></div>
        <button class="rx-circ" data-act="rx-close" aria-label="닫기" data-focus>${IC.x}</button></div>
      <p class="rx-note" style="font-size:var(--rx-body);color:#151515;margin-top:6px">약 줄을 정확히 나누지 못했어요.<br>읽은 글에서 약 같은 낱말을 골라 주세요.</p>
      <div class="ck-box"><div class="ck-h"><span>읽은 낱말<small>누르면 아래 목록에 들어가요</small></span></div>${chipsHTML(R)}</div>
      ${n ? `<p class="rx-legend" id="rxLegend">${legendHTML()}</p>` : ''}
      <div class="rx-lab">넣을 약 ${R.items.filter(i => !i.removed && !jkHide(i)).length}가지</div>
      ${n ? cardsHTML(R) : '<div class="rx-grp" style="padding:14px;font-size:var(--rx-sub);color:rgba(21,21,21,.55)">위 낱말을 누르면 여기에 들어가요</div><button class="rx-addm" data-act="rx-add-item">＋ 약 추가</button>'}
      ${n ? `<div class="rx-lab">함께 넣을게요</div>
      <div class="rx-grp"><button class="rx-row" data-act="rx-refill" aria-pressed="${R.refill}"><span class="rx-ck ${R.refill ? 'on' : ''}">${IC.ck}</span>
        <span class="rx-tx" style="flex:1"><b>처방약 타 오기</b><span class="s">${mdTxt(refill)} · ${md_ || 28}일치가 끝나는 날</span></span><i class="rx-tag">일정</i></button></div>` : ''}
      <button class="rx-ok" id="rxOk" data-act="rx-save" ${!onCount() || counts().pend || L.busy ? 'disabled' : ''}>${L.busy ? '넣는 중이에요…' : okText()}</button>
      <button class="rx-ok" style="background:rgba(21,21,21,.08);color:#151515;margin-top:8px" data-act="rx-retake">다시 찍기</button>
      <p class="rx-fine">기록·공유용이에요. 의료 조언이 아니에요.</p>`;
  }
  const maxDays = () => Math.max(0, ...L.rx.items.filter(i => i.on).map(i => num(i.days)).filter(n => n >= 1 && n <= 180));
  function vRxBody() {
    const R = L.rx, c = counts(), x = md(R.issued), md_ = maxDays(), refill = isoAdd(R.issued, md_ || 28);
    if (R.mode === 'pick') return vPickBody();
    if (!R.items.length) return `<div class="rx-grab"></div>
      <div class="rx-top"><div><small>처방전에서 읽었어요</small><h2 id="rxT">이대로 넣을까요?</h2></div>
        <button class="rx-circ" data-act="rx-close" aria-label="닫기" data-focus>${IC.x}</button></div>
      <p class="rx-note" style="font-size:var(--rx-body);color:#151515">약 줄을 찾지 못했어요. 다시 찍거나 직접 넣어 주세요.</p>
      <button class="rx-ok" data-act="rx-retake">다시 찍기</button>
      <p class="rx-fine">기록·공유용이에요. 의료 조언이 아니에요.</p>`;
    return `<div class="rx-grab"></div>
      <div class="rx-top"><div><small>처방전에서 읽었어요${R.issuedFound ? ` · ${x.m}월 ${x.d}일` : ''}</small><h2 id="rxT">이대로 넣을까요?</h2></div>
        <button class="rx-circ" data-act="rx-close" aria-label="닫기" data-focus>${IC.x}</button></div>
      <p class="rx-legend" id="rxLegend">${legendHTML()}</p>
      ${sumHTML(R)}
      <div class="rx-lab">약 ${R.items.filter(i => !i.removed && !jkHide(i)).length}가지</div>
      ${cardsHTML(R)}
      ${R.chips.length ? `<div class="ck-box"><div class="ck-h"><span>빠진 약이 있나요?<small>읽은 글에서 약 같은 낱말이에요. 누르면 위 목록에 들어가요</small></span></div>${chipsHTML(R)}</div>` : ''}
      <div class="rx-lab">함께 넣을게요</div>
      <div class="rx-grp"><button class="rx-row" data-act="rx-refill" aria-pressed="${R.refill}"><span class="rx-ck ${R.refill ? 'on' : ''}">${IC.ck}</span>
        <span class="rx-tx" style="flex:1"><b>처방약 타 오기</b><span class="s">${mdTxt(refill)} · ${md_ || 28}일치가 끝나는 날</span></span><i class="rx-tag">일정</i></button></div>
      ${R.more ? '<p class="rx-note"><b>약이 더 있을 수 있어요.</b> 빠진 약은 위의 ‘약 추가’로 넣어 주세요.</p>' : ''}
      <p class="rx-note"><b>${R.engine === 'ai' ? 'AI와 이 폰이' : '이 폰에서'}</b> 읽은 내용이에요. 노란 칸·빨간 칸은 원본과 꼭 맞춰 보세요. ${R.engine === 'ai' ? '곁에는 ' : ''}사진과 읽은 글은 저장하지 않고, 확인한 내용만 가족과 나눠요.</p>
      <button class="rx-ok" id="rxOk" data-act="rx-save" ${c.pend || !onCount() || L.busy ? 'disabled' : ''}>${L.busy ? '넣는 중이에요…' : okText()}</button>
      <p class="rx-fine">기록·공유용이에요. 의료 조언이 아니에요.</p>`;
  }
  function refreshRxFoot() {
    const b = document.getElementById('rxOk'), lg = document.getElementById('rxLegend'); if (!b) return;
    b.disabled = !!counts().pend || !L.rx.items.some(i => i.on && !i.removed); b.textContent = okText(); if (lg) lg.innerHTML = legendHTML();
  }

  /* ── 화면: 소견서 확인 시트 ── */
  function parseVisit(v) {
    const m = String(v).match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일(?:\s*\(([월화수목금토일])\))?/);
    return m ? { m: m[1], d: m[2], w: m[3] || '' } : null;
  }
  const deptOf = (v) => (String(v).split('·')[1] || '').trim();
  function vOpBody() {
    const O = L.op, pv = parseVisit(O.visit), dp = opDups(O), hidePrev = !pv && O.visits.some(v => visitDup(O, v));
    if (dp.all) return `<div class="rx-grab"></div>
      <div class="rx-top"><div><small>소견서에서 읽었어요 · ${T(O.dept)}</small><h2 id="rxT">이미 넣은<br>소견서예요</h2></div>
        <button class="rx-circ" data-act="rx-close" aria-label="닫기" data-focus>${IC.x}</button></div>
      ${vOpChips(O, dp)}
      <p class="rx-note">환자 이름·주민번호 칸은 읽지 않았어요. 원문은 이 창을 닫으면 지워져요.</p>
      <button class="rx-ok" data-act="rx-close">닫기</button>
      <p class="rx-fine">기록·공유용이에요. 의료 조언이 아니에요.</p>`;
    return `<div class="rx-grab"></div>
      <div class="rx-top"><div><small>소견서에서 읽었어요 · ${T(O.dept)}</small><h2 id="rxT">진단과 다음 진료를<br>확인해 주세요</h2></div>
        <button class="rx-circ" data-act="rx-close" aria-label="닫기" data-focus>${IC.x}</button></div>
      ${vOpChips(O, dp)}
      <div class="rx-form">
        <label>진단<input data-op="diag" value="${T(O.diag)}" placeholder="칩을 누르거나 직접 써 주세요"></label>
        <label>다음 진료<input data-op="visit" value="${T(O.visit)}" placeholder="예: 12월 26일(금) · 신경과 재진"></label>
        <label>주의할 점 <span>입력하신 내용은 간병일지에서 보실 수 있어요.</span><textarea data-op="note" rows="3" placeholder="소견서의 주의할 점">${T(O.note)}</textarea></label>
      </div>
      <div id="rxPrevW" ${hidePrev ? 'hidden' : ''}><div class="rx-lab">돌봄 카드에 이렇게 보여요</div>
      <div class="z-ticket" id="rxPrev" aria-hidden="true"><span class="z-tdt"><b class="z-num">${pv ? T(pv.d) : '?'}</b><small>${pv ? `${T(pv.m)}월 ${pv.w ? T(pv.w) + '요일' : ''}` : '—'}</small></span>
        <span class="t"><small>다음 병원 가는 날</small><b>${T(deptOf(O.visit) || '진료과를 적어 주세요')}</b></span></div></div>
      <details class="rx-raw"><summary>읽은 글 원문 보기</summary><p>${T(O.raw)}</p></details>
      <p class="rx-note">환자 이름·주민번호 칸은 읽지 않았어요. 원문은 이 창을 닫으면 지워져요.</p>
      <button class="rx-ok" id="rxOpOk" data-act="rx-opsave" ${opReady(O) && !L.busy ? '' : 'disabled'}>${L.busy ? '넣는 중이에요…' : opOkText(O)}</button>
      <p class="rx-fine">기록·공유용이에요. 의료 조언이 아니에요.</p>`;
  }
  /* 의심 표시 이유(앱 판단 / 종이 위치) */
  function flagWhy(it) {
    const f = it.flag;
    if (f.why === 'paper') return `종이에서는 ${RxParse.HEADN[f.to]} 칸이에요`;
    if (f.why === 'nodict') return '병명 사전에 없는 문장이에요';
    if (f.why === 'dict') return '병명 사전에 있는 이름이에요';
    if (f.why === 'visit') { const h = (it.text.match(/재\s*진|내\s*원|외\s*래/) || [''])[0].replace(/\s/g, ''); return h ? `‘${h}’이 들어 있어요` : '다음 진료 날짜가 들어 있어요'; }
    if (f.why === 'paperboth') return '종이 소견 칸에 병명이 함께 적혀 있어요';
    return '병명이 섞여 있어요 · 나눠 보낼 수 있어요';
  }
  const dupChip = (act, id, code, label) => `<button class="rx-oc dup" data-act="${act}" data-id="${id}" aria-pressed="false">${code ? `<b>${T(code)}</b>` : ''}<span>${label}</span><u>이미 있어요</u></button>`;
  function vOpChip(it) {
    if (!it.on && !it.mv && !it.open && opDup(L.op, it)) return dupChip('rx-otog', it.id, it.sec === 'dx' ? it.code : '', it.sec === 'dx' && it.code ? T(it.name) : T(opText(it) || it.text));
    const f = it.flag, canW = it.sec !== 'dx', mv = !f && it.mv, cls = ['rx-oc', it.on ? 'on' : '', f ? 'fl' : mv ? 'mv' : (it.open ? 'op' : ''), it.sec === 'dx' && !it.code ? 'nocode' : ''].join(' ');
    const label = it.sec === 'dx' && it.code ? T(it.name) : T(opText(it) || it.text);
    let h = `<button class="${cls}" data-act="rx-otog" data-id="${it.id}" aria-pressed="${it.on}">${it.on ? IC.ck : ''}${it.code && (it.sec === 'dx' || f) ? `<b>${T(it.code)}</b>` : ''}<span>${label}</span>${canW && !f ? `<em data-act="rx-owords" data-id="${it.id}">${it.open ? '접기' : '낱말로'}</em>` : ''}${!f ? `<em data-act="rx-omv" data-id="${it.id}">${mv ? '닫기' : '옮기기'}</em>` : ''}</button>`;
    if (mv) h += `<div class="rx-omv"><p>이 칩을 어디로 옮길까요?</p><div class="b">${['dx', 'note', 'plan'].filter(k => k !== it.sec).map(k => `<button data-act="rx-omove" data-id="${it.id}" data-to="${k}" style="background:${OSEC[k][1]}">${OSEC[k][2]}</button>`).join('')}<button data-act="rx-oout" data-id="${it.id}" style="background:#6E6A63">빼기</button></div><div class="f"><button data-act="rx-omv" data-id="${it.id}">그대로 둘게요</button></div></div>`;
    if (f) h += `<div class="rx-ofl"><span>${flagWhy(it)}</span>${f.kind === 'split' ? `<button data-act="rx-owords" data-id="${it.id}" style="background:#6E6A63">${it.open ? '접기' : '나눠 보내기'}</button>` : `<button class="k" data-act="rx-okeep" data-id="${it.id}">그대로</button><button data-act="rx-omove" data-id="${it.id}">${OSEC[f.to][2]} 옮기기</button>`}</div>`;
    if ((f || mv) && it.box && L.warp) h += `<div class="rx-ocrop"><i>${it.paper ? `종이의<br><b style="color:${OSEC[it.paper][1]}">${RxParse.HEADN[it.paper]}</b> 칸` : '종이에서<br>읽은 곳'}</i><div data-crop="${it.id}"></div></div>`;
    if (it.open && canW) {
      if (!it.words) it.words = it.text.split(' ').map((w, i) => ({ w, on: true, dx: !!(it.dxw && it.dxw[i]) }));
      const mix = it.flag && it.flag.kind === 'split';
      h += `<div class="rx-owp"><p>${mix ? `파란 낱말은 병명 사전에서 찾은 거예요 (${T(it.dxCode)})` : '넣을 낱말만 골라요'}</p><div class="rx-ocs">${it.words.map((w, i) => `<button class="rx-ow ${mix && w.dx ? 'dx' : (w.on ? 'on' : '')}" data-act="rx-oword" data-id="${it.id}" data-i="${i}" ${mix && w.dx ? 'disabled' : ''}>${!(mix && w.dx) && w.on ? IC.ck : ''}${T(w.w)}</button>`).join('')}</div>
        ${mix ? `<div class="rx-osp"><button class="b" data-act="rx-osplit" data-id="${it.id}">파란 낱말 → 병명</button><button data-act="rx-okeep" data-id="${it.id}">전부 소견에 두기</button></div>` : ''}</div>`;
    }
    return h;
  }
  /* 숫자를 못 읽은 날짜: 종이 조각을 보여 주고 몇 주·몇 개월인지 물어봐요. 답이 없으면 넣지 않아요 */
  const vOpLost = (O) => (O.lost || []).map(l => `<button class="rx-oc fl" disabled><span>? ${l.u} 후</span></button><div class="rx-ofl rx-olost"><span>몇 ${l.u} 후인가요? 숫자를 읽지 못했어요</span><div>${(l.u === '주' ? [1, 2, 4, 8] : [1, 2, 3, 6]).map(n => `<button data-act="rx-olost" data-id="${l.id}" data-v="${n}">${n}${l.u}</button>`).join('')}<button class="k" data-act="rx-olost" data-id="${l.id}" data-v="0">안 넣기</button></div></div>${l.src && L.warp ? `<div class="rx-ocrop"><i>종이에서<br>읽은 곳</i><div data-crop="${l.src}"></div></div>` : ''}`).join('');
  function vOpChips(O, dp) {
    const nf = O.items.filter(i => i.flag && (i.on || !opDup(O, i))).length + (O.lost || []).length;
    const sec = (k, body, hint) => `<div class="rx-osec"><div class="rx-osh"><span class="dot" style="background:${OSEC[k][1]}"></span>${OSEC[k][0]}<i>${hint}</i></div><div class="rx-ocs">${body}</div></div>`;
    const of = (k) => O.items.filter(i => i.sec === k), cnt = (k) => { const a = of(k), fl = a.filter(i => i.flag && (i.on || !opDup(O, i))).length; return a.length ? `${a.length}개${fl ? ` · ${fl}개 확인` : ''}` : ''; };
    const dx = of('dx'), note = of('note'), plan = of('plan');
    const iss = O.issuedFound ? (() => { const x = md(O.issued); return `발급 ${x.m}월 ${x.d}일 기준`; })() : '';
    return (dp.all ? '<div class="rx-odup"><b>새로 넣을 내용이 없어요</b>다시 넣으려면 그 내용을 눌러 주세요</div>' : `<p class="rx-legend">${nf ? `<span><i style="background:#F2B43C"></i>노란 칩 ${nf}개만 확인해 주세요</span>` : `<span class="done">${IC.ck} 누르면 아래 칸에서 빠지거나 들어가요</span>`}</p>${dp.n ? `<div class="rx-odup"><b>이미 있는 내용 ${dp.n}가지는 빼 두었어요</b>다시 넣으려면 그 내용을 눌러 주세요</div>` : ''}`)
      + sec('dx', dx.length ? dx.map(vOpChip).join('') : '<p class="rx-note" style="margin:0">병명을 찾지 못했어요. 아래 칸에 직접 써 주세요.</p>', cnt('dx'))
      + (note.length ? sec('note', note.map(vOpChip).join(''), cnt('note') + ' · 주의할 점에 들어가요') : '')
      + (O.visits.length || plan.length || (O.lost || []).length ? sec('plan', vOpLost(O) + O.visits.map(v => !v.on && visitDup(O, v) ? dupChip('rx-ovisit', v.id, '', `${T(v.label)} · ${T(mdTxt(v.date))}`) : `<button class="rx-oc ${v.on ? 'on' : ''}" data-act="rx-ovisit" data-id="${v.id}" aria-pressed="${v.on}">${v.on ? IC.ck : ''}<span>${T(v.label)} · ${T(mdTxt(v.date))}</span></button>`).join('') + plan.map(vOpChip).join(''), iss) : '');
  }
  /* 종이 조각: 반듯하게 편 사진에서 그 문장 자리만 잘라 그려요(폰 안에서만, 시트를 닫으면 함께 지워짐) */
  function fillCrops() {
    if (L.rx && window.RxWarp) document.querySelectorAll('#rxSheet [data-jk]').forEach(el => {
      const it = L.rx.items.find(x => x.id === el.dataset.jk); if (!it || el.firstChild) return;
      if (!L.warp || !it.box) { el.textContent = it.read; return; }
      /* 화면 크기에 맞춰 곱게 줄여요(글씨를 읽어야 하니까) */
      const c = RxWarp.cropStrip(L.warp, it.box, 10), w = Math.max(80, el.clientWidth - 16), k = Math.min(1, w / c.width, 72 / c.height), d = Math.min(3, window.devicePixelRatio || 1), o = document.createElement('canvas');
      o.width = Math.min(c.width, Math.round(c.width * k * d)); o.height = Math.max(1, Math.round(c.height * o.width / c.width)); const g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, o.width, o.height);
      o.style.width = Math.round(c.width * k) + 'px'; el.appendChild(o);
    });
    if (!L.op || !L.warp || !window.RxWarp) return;
    document.querySelectorAll('#rxSheet [data-crop]').forEach(el => { const it = L.op.items.find(x => x.id === el.dataset.crop); if (!it || !it.box || el.firstChild) return; el.appendChild(RxWarp.cropStrip(L.warp, it.box, 8)); });
  }
  function refreshOpPrev() {
    const O = L.op, pv = parseVisit(O.visit), p = document.getElementById('rxPrev');
    if (p) { p.querySelector('.z-num').textContent = pv ? pv.d : '?'; p.querySelector('.z-tdt small').textContent = pv ? `${pv.m}월 ${pv.w ? pv.w + '요일' : ''}` : '—'; p.querySelector('.t b').textContent = deptOf(O.visit) || '진료과를 적어 주세요'; }
    const b = document.getElementById('rxOpOk'); if (b) { b.disabled = !opReady(O); b.textContent = opOkText(O); }
    const pw = document.getElementById('rxPrevW'); if (pw && pv) pw.hidden = false;
  }

  /* ── 원본 보기: 반듯하게 편 사진에서 그 줄만 잘라 보여 줌(시트가 닫히면 함께 지워짐) ── */
  function vZoom(it) {
    return `<div class="rx-zoom" data-act="rx-zoomclose" role="dialog" aria-modal="true" aria-label="원본 보기"><div class="card" data-stop>
      <b style="font-size:var(--rx-item)">원본의 이 줄이에요</b>
      <div class="strip" id="rxStrip" style="white-space:normal;padding:8px"></div>
      <span style="font-size:var(--rx-sub);color:rgba(21,21,21,.65);line-height:1.5">읽은 글: <span class="rx-mono">${T(it ? it.read : '')}</span><br>손에 든 처방전과 맞춰 보세요.</span>
      <button class="rx-ok" style="margin-top:0" data-act="rx-zoomclose" data-focus>닫기</button></div></div>`;
  }
  function fillStrip(it) {
    const box = document.getElementById('rxStrip'); if (!box || !L.warp || !it || !it.box || !window.RxWarp) return;
    const c = RxWarp.cropStrip(L.warp, it.box, 14); c.style.cssText = 'display:block;width:100%;height:auto;border-radius:6px;background:#fff'; box.appendChild(c);
  }

  /* ── 그리기 ── */
  /* 키보드로 쓰는 사람에게만 닫기 버튼으로 초점을 옮겨요(손가락으로 열 때 노란 테두리가 뜨지 않게) */
  let kbd = false;
  document.addEventListener('keydown', () => { kbd = true; }, true);
  document.addEventListener('pointerdown', () => { kbd = false; }, true);
  function focusFirst() { if (!kbd) return; const f = ov.querySelector('[data-focus]'); if (f) try { f.focus({ preventScroll: true }); } catch (e) { } }
  function draw() {
    mount();
    if (L.step === 'consent') ov.innerHTML = vConsent();
    else if (L.step === 'cam') { ov.innerHTML = vCam(); attachCam(); }
    else if (L.step === 'crop') { ov.innerHTML = vCrop(); bindCrop(); }
    else if (L.step === 'read') ov.innerHTML = vRead();
    else if (L.step === 'aicrop') { ov.innerHTML = vCrop(); bindCrop(); }
    else if (L.step === 'airead') ov.innerHTML = vAiRead();
    else ov.innerHTML = '';
    setOpen(!!L.step); focusFirst();
  }
  /* 확인 시트: 처음엔 읽기 화면 위로 올라오고(뒤 화면이 비치지 않게), 그 뒤로는 시트 안만 다시 그림 */
  function sheetBody() { return L.step === 'op' ? vOpBody() : vRxBody(); }
  function showSheet() {
    const w = document.getElementById('rxReadWrap');
    if (w) { w.classList.remove('read'); w.classList.add('rx-sheeted'); }
    ov.insertAdjacentHTML('beforeend', `<div class="rx-dim" data-act="rx-close"></div><div class="rx-sheet tall" role="dialog" aria-modal="true" aria-labelledby="rxT" id="rxSheet">${sheetBody()}</div>`);
    /* 폰 시험용: 주소에 ?rxtime 이 있으면 읽는 데 걸린 시간만 맨 위에 작게(숫자만, 글은 안 보여 줌) */
    if (/[?&]rxtime/.test(location.search) && L.readMs) { const sh = document.getElementById('rxSheet'); if (sh) { const g = L.dbg || {}, rows = L.rx ? L.rx.items.length : (L.op ? L.op.items.length : 0);
        sh.insertAdjacentHTML('afterbegin', `<p id="rxTime" style="margin:0 0 6px;font:700 13px var(--fb);color:#2F5FC4;line-height:1.5">시험 표시 · 읽는 데 ${(L.readMs / 1000).toFixed(1)}초<br>카메라 ${T(g.video || '앨범')} · 사진 ${T(g.photo || '')} · 종이 폭 ${g.paper || '?'}px · 줄 ${g.lines || 0} · 찾은 것 ${rows} · 확신 ${g.conf || 0}%<br>남은 기울기 ${g.angle != null ? g.angle : 0}° · 지운 세로선 ${g.vlines || 0} · 모델 ${MODEL === 'best' ? '정확' : '빠름'}</p>`); } }
    fillCrops(); focusFirst();
  }
  function redrawSheet() {
    const sh = document.getElementById('rxSheet'); if (!sh) return;
    const top = sh.scrollTop; sh.classList.add('still'); sh.innerHTML = sheetBody(); fillCrops(); sh.scrollTop = top;
    const z = ov.querySelector('.rx-zoom'); if (z) z.remove();
  }
  function closeSheetAnim(after) {
    const sh = ov.querySelector('.rx-sheet'), dm = ov.querySelectorAll('.rx-dim');
    if (!sh) { after(); return; }
    sh.classList.remove('still'); sh.classList.add('leaving'); dm.forEach(d => { d.classList.remove('still'); d.classList.add('leaving'); });
    setTimeout(after, 300);
  }

  /* ── 카메라 ── */
  function camStop() { if (L.stream) { L.stream.getTracks().forEach(t => t.stop()); L.stream = null; } }
  function camStart() {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
      /* 12-01 폰 시험: 종이 폭이 사진에서 700픽셀보다 작으면 글자를 거의 못 읽어요 → 카메라가 줄 수 있는 가장 큰 영상(최대 4K)을 청해요 */
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 3840 }, height: { ideal: 2160 } }, audio: false })
        .then(m => { if (L.step !== 'cam') { m.getTracks().forEach(t => t.stop()); return; } L.stream = m; attachCam(); }).catch(() => { });
    } catch (e) { }
  }
  function attachCam() {
    const v = document.getElementById('rxVid'); if (!v || !L.stream) return;
    if (v.srcObject !== L.stream) { v.srcObject = L.stream; v.play && v.play().catch(() => { }); v.classList.add('live'); }
  }
  /* 사진 메모리: 닫을 때·다시 찍을 때 반드시 해제 */
  function dropPhoto() { if (L.photo) { try { URL.revokeObjectURL(L.photo); } catch (e) { } } L.photo = null; L.pw = L.ph = 0; aiDrop(); }
  /* 처음 모서리: 카메라로 찍은 건 틀 안쪽(8%), 앨범 사진은 거의 끝까지(2%) — 앨범엔 이미 잘라 둔 사진이 많아요 */
  function usePhoto(url, w, h, inset, pts) { const s = inset == null ? 0.08 : inset; dropPhoto(); L.photo = url; L.pw = w; L.ph = h; L.pts = pts || [[s, s], [1 - s, s], [1 - s, 1 - s], [s, 1 - s]]; camStop(); L.step = 'crop'; draw(); }
  function shoot() {
    const v = document.getElementById('rxVid');
    if (!v || !v.videoWidth) { const f = document.getElementById('rxFile'); if (f) f.click(); return; }   /* 카메라가 없으면 사진 고르기 */
    /* B안(12-01 폰 시험): 찍는 화면은 영상 가운데를 잘라 꽉 채워 보여 줘요(object-fit: cover).
       그래서 화면 속 노란 틀이 원래 영상의 어디인지 계산해 → 틀 둘레(10%)만 남기고 잘라 → 노란 점을 틀 자리에서 시작해요. */
    L.dbg = { video: v.videoWidth + '×' + v.videoHeight };
    const vw = v.videoWidth, vh = v.videoHeight, vr = v.getBoundingClientRect(), fr = (ov.querySelector('.sc-frame') || v).getBoundingClientRect();
    const sc = Math.max(vr.width / vw, vr.height / vh), ox = (vr.width - vw * sc) / 2, oy = (vr.height - vh * sc) / 2;
    const fx0 = (fr.left - vr.left - ox) / sc, fy0 = (fr.top - vr.top - oy) / sc, fx1 = (fr.right - vr.left - ox) / sc, fy1 = (fr.bottom - vr.top - oy) / sc;
    const mx = (fx1 - fx0) * 0.1, my = (fy1 - fy0) * 0.1;
    const cx0 = Math.max(0, Math.floor(fx0 - mx)), cy0 = Math.max(0, Math.floor(fy0 - my)), cx1 = Math.min(vw, Math.ceil(fx1 + mx)), cy1 = Math.min(vh, Math.ceil(fy1 + my));
    const cw = cx1 - cx0, ch = cy1 - cy0;
    const ok = cw > 40 && ch > 40, c = document.createElement('canvas');
    if (ok) { c.width = cw; c.height = ch; c.getContext('2d').drawImage(v, cx0, cy0, cw, ch, 0, 0, cw, ch); }
    else { c.width = vw; c.height = vh; c.getContext('2d').drawImage(v, 0, 0); }   /* 계산이 이상하면 전체를 써요 */
    const cl = (n) => Math.min(1, Math.max(0, n));
    const pts = ok ? (() => { const a = cl((fx0 - cx0) / cw), b = cl((fy0 - cy0) / ch), r = cl((fx1 - cx0) / cw), d = cl((fy1 - cy0) / ch); return [[a, b], [r, b], [r, d], [a, d]]; })() : null;
    c.toBlob(bl => { if (!bl) return; const w = c.width, h = c.height; c.width = c.height = 0; usePhoto(URL.createObjectURL(bl), w, h, null, pts); }, 'image/jpeg', 0.92);
  }
  function pickFile(file) {
    if (!file) return; L.dbg = {}; const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => usePhoto(url, im.naturalWidth, im.naturalHeight, 0.02);
    im.onerror = () => { try { URL.revokeObjectURL(url); } catch (e) { } };
    im.src = url;
  }
  window.rxTestPhoto = pickFile;   /* 시험용(합성 이미지 넣기). 실제 처방전 사진은 쓰지 않아요 */

  /* ── 모서리 끌기 (포인터·방향키) ── */
  function redrawCrop() {
    const box = document.getElementById('rxCrop'); if (!box) return;
    const w = box.clientWidth, h = box.clientHeight, pp = polyPath(w, h);
    box.querySelector('path').setAttribute('d', pp.d); box.querySelector('polygon').setAttribute('points', pp.pts);
    box.querySelectorAll('.rx-hdl').forEach((el, i) => { const p = CR().pts[i]; el.style.left = p[0] * 100 + '%'; el.style.top = p[1] * 100 + '%'; });
  }
  function bindCrop() {
    const box = document.getElementById('rxCrop'); if (!box) return;
    fitCrop();   /* 아래 글이 바뀌거나(AI 켜기·끄기) 화면이 돌아가도 다시 맞춰요 */
    if (window.ResizeObserver) { const wrap = box.closest('.sc-wrap'), ro = new ResizeObserver(() => { if (box.isConnected) fitCrop(); else ro.disconnect(); }); ro.observe(wrap); ro.observe(wrap.querySelector('.rx-cfoot')); }
    box.querySelectorAll('.rx-hdl').forEach(hd => {
      const i = +hd.dataset.h;
      hd.addEventListener('pointerdown', e => {
        e.preventDefault(); try { hd.setPointerCapture(e.pointerId); } catch (x) { }
        const r = box.getBoundingClientRect();
        const move = ev => { CR().pts[i] = [Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height))]; redrawCrop(); };
        const up = () => { hd.removeEventListener('pointermove', move); hd.removeEventListener('pointerup', up); hd.removeEventListener('pointercancel', up); };
        hd.addEventListener('pointermove', move); hd.addEventListener('pointerup', up); hd.addEventListener('pointercancel', up);
      });
      hd.addEventListener('keydown', e => {
        const d = { ArrowLeft: [-.02, 0], ArrowRight: [.02, 0], ArrowUp: [0, -.02], ArrowDown: [0, .02] }[e.key]; if (!d) return;
        e.preventDefault(); const p = CR().pts[i]; CR().pts[i] = [Math.min(1, Math.max(0, p[0] + d[0])), Math.min(1, Math.max(0, p[1] + d[1]))]; redrawCrop();
      });
    });
  }

  /* ── 읽기: ① 사진 반듯하게 펴기 → ② 글자 읽기(폰 안 Tesseract) → ③ 약 이름·병명 찾기 → ④ 칸에 나눠 담기 ──
     단계 표시는 그 자리에서 체크만 바뀌어요. 읽은 글 전체는 이 함수 안에서만 쓰고 버려요(소견서는 사람 정보 줄을 뺀 글만 남김). */
  const frame2 = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 30)));
  function loadImg(url) { return new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = url; }); }
  async function startRead() {
    const run = (L.run = (L.run || 0) + 1), alive = () => L.run === run && L.step === 'read', t0 = Date.now();
    L.step = 'read'; draw(); onProg();
    try {
      const eng = engine();
      await frame2();
      await Promise.all([loadScript('/js/rx-warp.js'), loadScript('/js/rx-parse.js')]); if (!alive()) return;
      const im = await loadImg(L.photo); if (!alive()) return;
      const out = await processImg(im, L.pts, L.type, {}, setReadStep, alive, eng); if (!out) return;
      if (L.warp) { L.warp.width = L.warp.height = 0; } L.warp = out.warp; L.dbg = Object.assign(L.dbg || {}, out.dbg);
      if (out.rx) L.rx = out.rx; else L.op = out.op;
      statStart();
      setReadStep(3); await frame2();
      L.readMs = Date.now() - t0;
      setReadStep(4); await new Promise(r => setTimeout(r, 250)); if (!alive()) return;
      if (L.type === 'rx' && LIVE() && aiReady() && await aiBegin(out)) return;
      if (!alive()) return;
      L.step = L.type === 'rx' ? 'rx' : 'op'; showSheet();
    } catch (e) {
      if (!alive()) return;
      const box = document.getElementById('rxSteps');
      if (box) box.innerHTML = `<p style="margin:0 0 14px;font-size:var(--rx-body);color:#fff;line-height:1.5">글자 읽는 도구를 받지 못했어요.<br>인터넷에 연결하고 다시 해 주세요.</p>
        <div class="rx-two" style="padding:0 20px 0 0"><button class="l" data-act="rx-close">닫기</button><button class="r" data-act="rx-read">다시 해 보기</button></div>`;
    }
  }

  /* 사진 한 장 처리. opt 로 각 단계를 끌 수 있어요(합성 시험에서 고치기 전·후 비교용 — 앱은 모두 켬)
     opt: { noDeskew, noLines, noWords, noCells } */
  async function processImg(im, pts, type, opt, step, alive, eng) {
    opt = opt || {}; step = step || (() => { }); alive = alive || (() => true);
    const isRx = type === 'rx', iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    /* 합성 시험(docs/rx-stage3)으로 고른 설정: 처방전 = 회색조 + 한 덩어리 표(PSM 6), 소견서 = 빛 고르게(적응 이진화) + 여러 줄 글(PSM 4) */
    const w = RxWarp.warp(im, pts, isRx ? { maxSide: 2000, flat: 1, denoise: 1, noiseMin: 3 } : { maxSide: 1800, binarize: true, k: 0.08, win: 51 });
    /* A. 남은 기울기 자동 보정 → '원본에서 보기'는 이 그림에서 잘라요 */
    const ds = opt.noDeskew ? { canvas: w.canvas, angle: 0 } : RxWarp.deskew(w.canvas); if (ds.canvas !== w.canvas) w.canvas.width = w.canvas.height = 0;
    const warp = ds.canvas;
    /* C. 표 선 지우기(읽기용 사본에서만). 지운 세로선 위치는 처방전 칸 찾기(B·D)에. (12-02) 소견서도 지워요 — 표 모양 소견서의 왼쪽 제목 칸(상병명·소견)을 못 읽었음 */
    let ocr = warp, rl = { vLines: [], hLines: [] };
    if (!opt.noLines) { ocr = document.createElement('canvas'); ocr.width = warp.width; ocr.height = warp.height; ocr.getContext('2d').drawImage(warp, 0, 0); rl = RxWarp.removeLines(ocr); }
    step(1); await frame2();
    await (eng || engine()); if (!alive()) return null;
    await ENG.worker.setParameters({ tessedit_pageseg_mode: isRx ? '6' : '4', preserve_interword_spaces: '1', tessedit_char_whitelist: '' });
    const res = await ENG.worker.recognize(ocr, {}, { text: true, blocks: true }); if (!alive()) return null;
    step(2); await frame2();
    const lines = [], words = []; (res.data.blocks || []).forEach(b => (b.paragraphs || []).forEach(p => (p.lines || []).forEach(l => { const lw = (l.words || []).map(x => ({ text: x.text, conf: x.confidence, box: x.bbox })); lines.push({ text: l.text, conf: l.confidence, box: l.bbox, words: lw }); lw.forEach(x => words.push(x)); })));
    /* 시험 표시용 숫자(글은 담지 않음): 종이가 사진에서 몇 픽셀 폭이었나·줄 수·평균 확신·남은 기울기·지운 세로선 */
    const d = (a, b) => Math.hypot((a[0] - b[0]) * iw, (a[1] - b[1]) * ih);
    const dbg = { photo: iw + '×' + ih, paper: Math.round((d(pts[0], pts[1]) + d(pts[3], pts[2])) / 2), lines: lines.length, conf: Math.round(res.data.confidence || 0), angle: Math.round(ds.angle * 10) / 10, vlines: rl.vLines.length };
    const out = { warp, dbg };
    if (isRx) {
      const parsed = opt.noWords ? Object.assign(RxParse.parseRx(lines), { chips: [] }) : await readRx(ocr, lines, opt.noCells ? words : words, rl, alive, opt); if (!alive()) return null;
      parsed.rows.forEach(r => { if (!r.box) { const l = lines.find(x => x.text.includes(r.read.split(' ')[0])); if (l) r.box = l.box; } });
      out.rx = buildRx(parsed); out.aiLines = lines; out.parsed = parsed;
    } else {
      if (!ENG.kcd) { try { ENG.kcd = (await fetch('/data/' + (ENG.kcdFile || 'kcd-sample.json')).then(r => r.json())).codes || {}; } catch (e) { ENG.kcd = {}; } }
      out.op = buildOp(lines.map(l => ({ text: l.text, box: l.box, words: l.words })), rl);
    }
    if (ocr !== warp) ocr.width = ocr.height = 0;
    return out;
  }
  /* 합성 시험 페이지용(docs/rx-stage3). 사진·글을 밖으로 보내지 않아요 */
  window.rxSetLangs = async (l) => { if (l === LANGS) return; LANGS = l; if (ENG.worker) { try { await ENG.worker.terminate(); } catch (e) { } } ENG.p = null; ENG.worker = null; ENG.ready = false; };
  window.rxSetModel = async (m) => { if (m === MODEL) return; MODEL = m; if (ENG.worker) { try { await ENG.worker.terminate(); } catch (e) { } } ENG.p = null; ENG.worker = null; ENG.ready = false; };
  window.RxRead = async (im, pts, type, opt) => { await Promise.all([loadScript('/js/rx-warp.js'), loadScript('/js/rx-parse.js')]); await engine(); const t0 = performance.now(); const o = await processImg(im, pts, type, opt); o.ms = Math.round(performance.now() - t0); return o; };

  /* ══ AI로 읽기 (rx-ai-design.md, 시안 B 2026-12-25) ══
     폰이 먼저 다 읽고 → 약 표 자리를 잡아 보낼 사진을 보여 주고 → 사람이 두 가지를 확인하고 눌러야만 보내요.
     안 되거나 늦으면 이미 읽어 둔 폰 결과로 그대로 이어 가요. 사진·AI 답은 이 층 안에서만 쓰고 닫을 때 버려요. */
  const aiReady = () => !!(L.aiOn && L.aiOn.who === who_());
  const aiNoKey = () => 'rxAiNo:' + who_() + ':' + (L.aiOn ? L.aiOn.version : '');
  const aiSaidNo = () => { try { return localStorage.getItem(aiNoKey()) === '1'; } catch (e) { return false; } };
  async function aiCheck() {
    if (!LIVE() || !DB.rxAiStatus) { L.aiOn = null; return; }
    const w = who_(), r = await DB.rxAiStatus().catch(() => null);
    L.aiOn = r ? { who: w, agreed: r.agreed, version: r.version } : null; aiRefresh();
  }
  const aiUse = () => aiReady() && L.type === 'rx';
  const camTip = () => aiUse() && L.aiOn.agreed ? '약 표 부분만, 보여 드리고 나서 AI에 보내요' : '찍은 사진은 이 폰에서만 읽어요';
  function aiLine() {
    if (!aiUse()) return `<span class="rx-lock">${IC.lock}사진은 이 폰 밖으로 나가지 않아요</span>`;
    return L.aiOn.agreed ? `<span class="rx-lock">약 표만, 보여 드리고 나서 AI에 보내요</span><button class="ai-lk w" data-act="rx-ai-off">AI로 읽기 끄기</button>`
      : `<span class="rx-lock">${IC.lock}사진은 이 폰 밖으로 나가지 않아요</span><button class="ai-lk w" data-act="rx-ai-ask">AI로 더 정확하게 읽기 (선택)</button>`;
  }
  function aiRefresh() {
    const t = document.getElementById('rxCamTip'), l = document.getElementById('rxAiLine');
    if (t) t.textContent = camTip(); if (l) l.innerHTML = aiLine();
  }
  function aiDrop() { const a = L.ai; L.ai = null; if (!a) return; if (a.photo) { try { URL.revokeObjectURL(a.photo); } catch (e) { } } a.jpg = ''; a.lines = a.parsed = null; }

  /* ── 겹쳐 올리는 시트(동의·보내기 전 확인) ── */
  function aiSheet(html) {
    const old = document.getElementById('rxAiSheet');
    if (old) { const top = old.scrollTop; old.classList.add('still'); old.innerHTML = html; old.scrollTop = top; return; }
    ov.insertAdjacentHTML('beforeend', `<div class="rx-dim" id="rxAiDim"></div><div class="rx-sheet" role="dialog" aria-modal="true" aria-labelledby="rxAiT" id="rxAiSheet">${html}</div>`); focusFirst();
  }
  function closeAiSheet() { ['rxAiSheet', 'rxAiDim'].forEach(i => { const e = document.getElementById(i); if (e) e.remove(); }); }
  const aiCk = (on) => `<span class="rx-ck ${on ? 'on' : ''}">${IC.ck}</span>`;
  /* 선택 동의 — 문구 ai-1 (2026-12-26 사용자 확정). 바꾸면 서버 RX_CONSENT 버전도 바꿔 다시 물어요 */
  function aiAskDraw() {
    aiSheet(`<div class="rx-grab"></div>
      <div class="rx-top"><div><small>고르지 않아도 처방전을 찍을 수 있어요</small><h2 id="rxAiT">AI로 더 정확하게<br>읽을까요?</h2></div></div>
      <button class="rx-cbox2" data-act="rx-ai-c" aria-pressed="${!!L.ac}" data-focus>${aiCk(L.ac)}<span><b>AI로 더 정확하게 읽기 (선택)</b><span class="s">처방전에서 <b style="display:inline;font-size:inherit">약 표 부분 사진만</b> 미국 회사 Vercel을 거쳐 OpenAI에 보내 글자를 읽어요. 보내기 전에 어떤 사진이 나가는지 보여 드려요.</span><span class="s">약 이름은 건강정보예요. AI 학습에는 쓰지 않지만, OpenAI가 악용을 막으려고 보통 30일까지 보관할 수 있고 그동안은 우리가 지울 수 없어요.</span></span></button>
      <p class="rx-note">동의하지 않아도 이 폰에서 읽을 수 있고, 언제든 끌 수 있어요. 돌보는 분 본인(또는 법정대리인)께도 동의를 받아 주세요.</p>
      <button class="rx-ok" data-act="rx-ai-yes" ${L.ac && !L.busy ? '' : 'disabled'}>${L.busy ? '동의를 남기는 중이에요…' : '동의하고 AI로 읽기'}</button>
      <div class="ai-lks"><button data-act="rx-ai-no" ${L.busy ? 'disabled' : ''}>이 폰에서만 읽을게요</button></div>`);
  }
  function aiAskOpen() { if (!aiUse() || L.busy) return; L.ac = false; aiAskDraw(); }
  async function aiYes() {
    if (!L.ac || L.busy || !aiReady()) return; const step = L.step, run = L.run;
    L.busy = true; aiAskDraw(); const ok = await DB.rxAiConsent(L.aiOn.version, true); L.busy = false;
    if (ok && aiReady()) { L.aiOn.agreed = true; try { localStorage.removeItem(aiNoKey()); } catch (e) { } }
    if (L.step !== step || L.run !== run || !document.getElementById('rxAiSheet')) return;
    if (!ok) { aiAskDraw(); toast('동의를 남기지 못했어요. 인터넷을 확인하고 다시 눌러 주세요'); return; }
    closeAiSheet(); if (step === 'aiask') aiSendOpen(); else aiRefresh();
  }
  function aiNo() {
    if (L.busy) return; try { localStorage.setItem(aiNoKey(), '1'); } catch (e) { }
    if (L.step === 'aiask') aiPhone(); else closeAiSheet();
  }
  async function aiOff() {
    if (L.busy || !aiReady()) return; L.busy = true; const ok = await DB.rxAiConsent(L.aiOn.version, false); L.busy = false;
    if (ok && aiReady()) { L.aiOn.agreed = false; try { localStorage.setItem(aiNoKey(), '1'); } catch (e) { } aiRefresh(); }
    toast(ok ? 'AI로 읽기를 껐어요. 이제 이 폰에서만 읽어요' : '끄지 못했어요. 인터넷을 확인하고 다시 눌러 주세요');
  }

  /* ── 보낼 약 표 자리: 폰이 찾은 약 줄 위아래로 넉넉히. 폰이 놓친 약도 들어가게 사람이 확인하고 고쳐요 ── */
  function aiFrame(o) {
    const W = o.warp.width, H = o.warp.height, bs = (o.parsed.rows || []).map(r => r.box).filter(Boolean);
    let y0 = H * 0.2, y1 = H * 0.65;
    if (bs.length) { const h = Math.max(H * 0.012, bs.reduce((a, b) => a + (b.y1 - b.y0), 0) / bs.length); y0 = Math.min(...bs.map(b => b.y0)) - h * 3.2; y1 = Math.max(...bs.map(b => b.y1)) + h * 3.2; }
    /* 첫 약보다 위에 있는 사람 정보 줄은 틀 밖으로 */
    const top = bs.length ? Math.min(...bs.map(b => b.y0)) : y1;
    o.lines.forEach(l => { if (l.box && l.box.y1 <= top && aiHide(l.text)) y0 = Math.max(y0, l.box.y1 + 4); });
    const a = Math.max(0, y0 / H), b = Math.min(1, y1 / H), x = 0.01; return [[x, a], [1 - x, a], [1 - x, b], [x, b]];
  }
  /* 사람 정보로 보이는 글: 주민번호·전화번호 꼴, 성명·환자, 가족방에 있는 이름. 폰이 못 읽은 글자는 못 가려요(보조 장치) */
  const PII_NUM = /\d{6}\s*[-–~]?\s*[1-8][\d*]{3,6}|0\d{1,2}[-.\s)]\s?\d{3,4}[-.\s]\d{4}/, PII_LAB = /성\s*명|환\s*자|주\s*민|생년월일/;
  function aiNames() { const S_ = AS() || {}, n = [S_.pt, me()].concat((S_.members || []).map(m => m && m.name), Object.keys(typeof FAM !== 'undefined' && FAM ? FAM : {})); return [...new Set(n.map(x => String(x || '').replace(/\s/g, '')).filter(x => /^[가-힣]{2,5}$/.test(x)))]; }
  function aiHide(text) { const t = String(text || ''), q = t.replace(/\s/g, ''); return PII_NUM.test(t) || PII_LAB.test(t) || aiNames().some(n => q.includes(n)); }
  function aiShot() {
    const A = L.ai, W = L.warp.width, H = L.warp.height, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.drawImage(L.warp, 0, 0); g.fillStyle = '#fff'; const names = aiNames();
    const rows = (A.parsed.rows || []).map(r => r.box).filter(Boolean), cover = (b) => g.fillRect(b.x0 - 4, b.y0 - 4, b.x1 - b.x0 + 8, b.y1 - b.y0 + 8);
    for (const l of A.lines) {
      if (!l.box || !aiHide(l.text)) continue;
      const mid = (l.box.y0 + l.box.y1) / 2, drug = rows.some(b => mid >= b.y0 && mid <= b.y1);
      if (!drug) { cover(l.box); continue; }
      /* 약 줄과 겹치면 줄을 통째로 지우지 않고 그 낱말만 */
      (l.words || []).forEach(w => { const q = String(w.text).replace(/\s/g, ''); if (w.box && (PII_NUM.test(w.text) || names.some(n => q.includes(n)))) cover(w.box); });
    }
    const P = A.pts, d = (a, b) => Math.hypot((a[0] - b[0]) * W, (a[1] - b[1]) * H), side = Math.max(d(P[0], P[1]), d(P[3], P[2]), d(P[0], P[3]), d(P[1], P[2]));
    let out = RxWarp.warp(c, P, { maxSide: Math.max(300, Math.min(1600, Math.round(side))) }).canvas, url = '';
    for (const q of [0.88, 0.75, 0.6]) { url = out.toDataURL('image/jpeg', q); if (url.length < 1300000) break; }
    c.width = c.height = 0; out.width = out.height = 0; A.jpg = url;
  }
  /* 폰이 다 읽은 뒤: 동의했으면 보내기 전 확인, 아직이면 한 번만 묻기. false 면 예전 그대로 폰 결과로 */
  async function aiBegin(o) {
    if (!L.aiOn.agreed && aiSaidNo()) return false;
    const run = L.run, A = { lines: o.aiLines, parsed: o.parsed, photo: '', pw: o.warp.width, ph: o.warp.height, pts: null, k1: false, k2: false, jpg: '' };
    try { A.pts = aiFrame({ warp: o.warp, lines: A.lines, parsed: A.parsed }); const bl = await new Promise(r => o.warp.toBlob(r, 'image/jpeg', 0.9)); if (!bl) return false; if (L.run !== run || L.step !== 'read') return true; A.photo = URL.createObjectURL(bl); }
    catch (e) { return false; }
    aiDrop(); L.ai = A;
    if (L.aiOn.agreed) aiSendOpen(); else { L.step = 'aiask'; L.ac = false; aiAskDraw(); }
    return true;
  }
  function aiSendOpen() {
    if (!L.ai || !L.warp) return; const A = L.ai; A.k1 = A.k2 = false;
    try { aiShot(); } catch (e) { aiPhone(); return; }
    if (L.step === 'aicrop') { L.step = 'read'; draw(); setReadStep(4); }
    L.step = 'aisend'; closeAiSheet(); aiSendDraw();
  }
  function aiSendDraw() {
    const A = L.ai; if (!A) return;
    aiSheet(`<div class="rx-grab"></div>
      <div class="rx-top"><div><small>노란 틀 안쪽만 AI에 보내요</small><h2 id="rxAiT">이 사진을 보낼까요?</h2></div></div>
      <img class="ai-cut" src="${A.jpg}" alt="AI에 보낼 약 표 사진">
      <button class="ai-ck" data-act="rx-ai-k" data-v="k1" aria-pressed="${A.k1}" data-focus>${aiCk(A.k1)}약이 모두 보여요</button>
      <button class="ai-ck" data-act="rx-ai-k" data-v="k2" aria-pressed="${A.k2}">${aiCk(A.k2)}이름·주민번호는 안 보여요</button>
      <button class="rx-ok" data-act="rx-ai-send" ${A.k1 && A.k2 ? '' : 'disabled'}>AI로 읽기</button>
      <div class="ai-lks"><button data-act="rx-ai-fix">틀 고치기</button><button data-act="rx-ai-phone">이 폰에서만 읽기</button></div>`);
  }
  function vAiRead() {
    const steps = ['약 표만 보내기', 'AI가 글자 읽기', '폰에서 읽은 것과 비교하기', '칸에 나눠 담기'];
    return `<div class="sc-wrap read" role="dialog" aria-modal="true" aria-label="AI가 약 이름을 읽고 있어요" id="rxReadWrap">
      <div class="sc-view"><div class="ai-sent"><img class="ai-cut" src="${L.ai.jpg}" alt=""><p>이 부분만 보냈어요</p></div></div>
      ${head('AI가 약 이름을 읽고 있어요')}
      <div class="sc-foot"><div class="rx-steps" id="rxSteps" aria-live="polite" style="padding-bottom:20px">${steps.map((t, i) => `<div class="${i === 0 ? 'done' : i === 1 ? 'on' : ''}"><i>${IC.ck}</i>${t}</div>`).join('')}</div>
        <div class="rx-two"><button class="l" data-act="rx-ai-phone">폰에서 읽은 것으로 계속</button></div></div></div>`;
  }
  /* 폰 결과로 계속: 기다리던 AI 답은 늦게 와도 버려요 */
  function aiPhone(msg) {
    if (!L.rx) return; L.run = (L.run || 0) + 1; closeAiSheet();
    if (L.step === 'aicrop') { L.step = 'read'; draw(); setReadStep(4); }
    L.step = 'rx'; showSheet(); aiDrop(); if (msg) toast(msg);
  }
  const AI_WHY = { day: '오늘 AI로 읽을 수 있는 횟수를 다 썼어요', month: '이번 달 AI로 읽을 수 있는 횟수를 다 썼어요', slow: 'AI가 늦어져요', consent: 'AI 동의를 다시 확인해야 해요' };
  async function aiSend() {
    const A = L.ai; if (!A || !A.k1 || !A.k2 || L.step !== 'aisend' || !aiReady() || !L.aiOn.agreed) return;
    const run = (L.run = (L.run || 0) + 1), t0 = Date.now(), alive = () => L.run === run && L.step === 'airead' && L.ai === A;
    L.step = 'airead'; draw();
    const r = await DB.rxAiRead(A.jpg.split(',')[1]).catch(() => ({ ok: false, why: 'ai' })); if (!alive()) return;
    if (r && r.why === 'consent' && L.aiOn) L.aiOn.agreed = false;
    if (!r || !r.ok || !Array.isArray(r.rows) || !r.rows.length) { aiPhone((AI_WHY[r && r.why] || 'AI가 읽지 못했어요') + '. 이 폰에서 읽은 것을 보여 드려요'); return; }
    let rx; try { setReadStep(2); await frame2(); if (!alive()) return; rx = aiMerge(r.rows, L.rx, A.parsed); rx.more = !!r.more; } catch (e) { if (alive()) aiPhone('AI가 읽지 못했어요. 이 폰에서 읽은 것을 보여 드려요'); return; }
    L.rx = rx; statStart(); L.readMs = (L.readMs || 0) + (Date.now() - t0);
    setReadStep(4); await new Promise(z => setTimeout(z, 250)); if (!alive()) return;
    L.step = 'rx'; showSheet(); aiDrop();
  }

  /* ── 합치기: AI 답을 그대로 믿지 않아요 (§3-3) ──
     사전에 있고 폰과 같음 → 보통 줄 · 폰과 다름/사전에 없음/흐림 → 물어봄 · AI만 찾음 → 글씨로 알림(규칙 나) · 폰만 찾음 → 물어봄 */
  const aiKey = (s) => window.RxParse.pretty(unitTxt(s)).replace(/\([^)]*\)/g, '').replace(/\s/g, '').toLowerCase();
  let aiDict = null;
  function aiKnown(n) { if (!aiDict || aiDict.src !== ENG.dict) aiDict = { src: ENG.dict, set: new Set((ENG.dict || []).map(d => aiKey(d[0]))) }; return aiDict.set.has(aiKey(n)); }
  /* 이름을 사람이 고르게: 이미 정해진 줄도 고를 때까지 넣기가 막혀요 */
  function askName(it, cands, ask) {
    const seen = new Set(); it.kind = 'name'; it.ask = ask || ''; it.choice = null; it.existing = false; it.famName = ''; it.chg = ''; it.name = ''; it.prod = ''; it.mg = null; it.near = false;
    it.cands = cands.filter(c => c && c.v && !seen.has(aiKey(c.v)) && seen.add(aiKey(c.v))).slice(0, 4);
  }
  /* 정해진 줄·묻는 줄에서 후보 꺼내기 */
  const candsOf = (it, note) => it.kind !== 'name' ? [it.existing ? { v: it.famName || it.name, prod: it.prod, note: FAMN } : { v: it.name, prod: '', note, ai: true }]
    : (it.mg ? it.mg.opts.map(o => ({ v: it.mg.name + ' ' + o, prod: '', note })).filter(c => !it.mg.sel || c.v.endsWith(' ' + it.mg.sel)).slice(0, 2) : []).concat(it.cands || []);
  function aiMerge(rows, phone, parsed) {
    const P = window.RxParse, ph = phone.items, S0 = (n) => String(n == null ? '' : n), used = new Set(), pair = [];
    /* 이름이 가까운 것부터 짝짓기(같으면 순서가 가까운 쪽) */
    const all = []; rows.forEach((a, i) => { if (a.name) ph.forEach((p, j) => { const d = Math.min(P.dJ(a.name, p.read || ''), p.name && p.kind !== 'name' ? P.dJ(a.name, p.prod || p.name) : 1); if (d < 0.4) all.push([d + Math.abs(i - j) * 0.005, i, j]); }); });
    all.sort((x, y) => x[0] - y[0]).forEach(([, i, j]) => { if (pair[i] == null && !used.has(j)) { pair[i] = j; used.add(j); } });
    /* AI가 이름을 못 읽은 줄: 앞뒤 짝 사이에 폰 줄이 딱 하나 남으면 그 줄 */
    rows.forEach((a, i) => {
      if (a.name || pair[i] != null) return; let lo = -1, hi = ph.length;
      for (let k = i - 1; k >= 0; k--) if (pair[k] != null) { lo = pair[k]; break; } for (let k = i + 1; k < rows.length; k++) if (pair[k] != null) { hi = pair[k]; break; }
      const fr = ph.map((_, j) => j).filter(j => j > lo && j < hi && !used.has(j)); if (fr.length === 1) { pair[i] = fr[0]; used.add(fr[0]); }
    });
    /* 폰이 글자를 깨뜨려 이름으로는 못 짝지은 줄: 앞뒤 짝 사이 같은 자리에서 함량이 같거나(또는 세 숫자가 모두 같고) 폰이 비슷한 약도 못 댄 줄이면
       같은 줄로 봐요. 이름은 견줄 수 없으니 'AI만 찾은 약'으로 알리고, 자리(원본 보기)만 빌려요 */
    const weak = [], gapOf = (i) => { let lo = -1, hi = ph.length; for (let k = i - 1; k >= 0; k--) if (pair[k] != null) { lo = pair[k]; break; } for (let k = i + 1; k < rows.length; k++) if (pair[k] != null) { hi = pair[k]; break; } return [lo, hi]; };
    const mgOf = (n) => (unitTxt(n).toLowerCase().match(/[\d.\/]+(?=\s*(?:mcg|mg|g))/g) || []).pop() || '';
    rows.forEach((a, i) => {
      if (!a.name || pair[i] != null) return; const [lo, hi] = gapOf(i), free = ph.map((_, j) => j).filter(j => j > lo && j < hi && !used.has(j) && ph[j].kind === 'name' && !(ph[j].cands || []).length), m = mgOf(a.name);
      let need = 0; for (let k = 0; k < rows.length; k++) if (pair[k] == null && rows[k].name) { const g = gapOf(k); if (g[0] === lo && g[1] === hi) need++; }
      const same = (p) => ['dose', 'freq', 'days'].every(k => num(a[k]) === num(p[k])); let j = free.find(x => m && mgOf(ph[x].read) === m);
      if (j == null && need >= free.length) j = free.find(x => same(ph[x]) && (!mgOf(ph[x].read) || !m)); if (j != null) { weak[i] = j; pair[i] = j; used.add(j); }
    });
    /* 폰이 앞글자를 놓친 줄(글루포민서방정 → 민서방정 1... one): 한글이 AI 약 이름의 뒷부분과 네 글자 이상 같으면 같은 줄로 봐요(순서는 안 봐요).
       그런 AI 약이 둘 이상이거나 함량이 다르면 합치지 않고 그대로 물어요 */
    const tail = (s) => (String(s || '').match(/[가-힣]+/g) || []).sort((x, y) => y.length - x.length)[0] || '';
    ph.forEach((p, j) => {
      if (used.has(j) || p.kind !== 'name') return; const t = tail(p.read), pm = mgOf(p.read); if (t.length < 4) return;
      const c = rows.map((_, i) => i).filter(i => rows[i].name && tail(rows[i].name).endsWith(t)); if (c.length !== 1 || pair[c[0]] != null) return;
      const am = mgOf(rows[c[0]].name); if (pm && am && pm !== am) return;
      weak[c[0]] = j; pair[c[0]] = j; used.add(j);
    });
    const items = rows.slice(0, 20).map((a, i) => {
      const pw = weak[i] != null ? ph[weak[i]] : null, p = !pw && pair[i] != null ? ph[pair[i]] : null, nm = S0(a.name).trim(), id = 'r' + (i + 1);
      const it = rowToItem({ read: nm || (p ? p.read : ''), dose: S0(a.dose), freq: S0(a.freq), days: S0(a.days), usage: S0(a.usage), unit: p ? p.unit : '', box: p ? p.box : pw ? pw.box : null, conf: 95 }, id);
      const known = !!nm && aiKnown(nm), inCard = !!nm && cardMeds().some(r => aiKey(r[0]) === aiKey(nm));
      /* 사전에 글자까지 똑같이 있으면 '비슷한 다른 약' 때문에 다시 묻지 않아요. 카드에 비슷한 약이 있을 때는 그대로 물어요 */
      if (it.kind === 'name' && known && !it.near && !(it.cands || []).some(c => c.note === FAMN)) { it.name = P.pretty(nm); it.prod = it.name; it.existing = false; it.mg = null; it.cands = null; it.kind = 'num'; }
      if (!nm) askName(it, p ? candsOf(p, '폰이 읽은 이름') : [], '');
      else if (a.unclear) askName(it, candsOf(it, 'AI가 읽은 이름').concat(p ? candsOf(p, '폰이 읽은 이름') : []), '');
      /* 사전에도 카드에도 없는 이름은 비슷한 약으로 저절로 바꾸지 않아요 (리피토정 → 리피톨정) */
      else if (!known && !inCard) askName(it, [{ v: P.pretty(nm), prod: '', note: '읽은 그대로 · 약 목록에는 없는 이름이에요', ai: true }].concat(candsOf(it, '비슷한 약')), '');
      else if (p && it.kind !== 'name') {
        const me_ = aiKey(nm), pn = p.kind !== 'name' ? [p.name, p.prod] : candsOf(p, '').map(c => c.v);
        const same = pn.some(v => v && aiKey(v) === me_) || (p.kind !== 'name' && p.existing && it.existing && p.famName === it.famName && strKey(strOf(p.src)) === strKey(strOf(it.src)));
        if (!same) askName(it, candsOf(it, 'AI가 읽은 이름').concat(candsOf(p, '폰이 읽은 이름')), 'diff');
      }
      if (!p && nm) it.aiOnly = true;
      /* 숫자: 둘 다 있을 법한 값인데 서로 다르면 사람이 골라요. AI가 못 읽은 칸은 비워 둬요 */
      if (p) for (const k of ['dose', 'freq', 'days']) if (okNum(k, it[k], it.unit) && okNum(k, p[k], p.unit) && num(it[k]) !== num(p[k])) (it.diff = it.diff || {})[k] = { ai: it[k], ph: p[k] };
      it._j = pair[i]; return it;
    });
    /* 폰만 찾은 줄: 버리지 않고 제자리(앞 줄 다음)에 물어보는 줄로 */
    ph.forEach((p, j) => {
      if (used.has(j)) return;
      /* AI 줄에 이미 있는 약을 폰이 한 번 더(또는 깨뜨려) 읽은 줄은 빼요: 이름이 같고 함량이 같거나 폰이 함량을 못 읽음 */
      const pv = p.kind !== 'name' ? p.prod || p.name : ((p.cands || [])[0] || {}).v || '', ps = strKey(strOf(pv)) || mgOf(p.read);
      if (pv && items.some(it => { const n = it.kind === 'name' ? it.read : it.prod || it.name; return aiKey(plainName(n)) === aiKey(plainName(pv)) && (!ps || strKey(strOf(n)) === strKey(strOf(pv))); })) return;
      if (p.kind !== 'name') askName(p, candsOf(p, '폰이 읽은 이름'), 'phone'); else p.ask = 'phone';
      p.id = 'p' + (j + 1); p._j = j; let at = -1; items.forEach((it, i) => { if (it._j != null && it._j < j) at = i; }); items.splice(at + 1, 0, p);
    });
    items.forEach(it => { delete it._j; });
    const R = buildRx(parsed, items); R.engine = 'ai'; R.mode = 'list'; return R;
  }
  const DIFF_Q = { dose: '한 번에 얼마나인가요?', freq: '하루에 몇 번인가요?', days: '며칠 치인가요?' }, DIFF_U = { dose: '', freq: '번', days: '일' };
  const diffKeys = (it) => it.diff ? ['dose', 'freq', 'days'].filter(k => it.diff[k]) : [];
  const diffHTML = (it, ks) => ks.map(k => { const d = it.diff[k], b = (v, s) => `<button data-act="rx-ai-num" data-id="${it.id}" data-k="${k}" data-v="${T(v)}">${k === 'dose' ? T(amtShort(num(v), doseUnit(Object.assign({}, it, { dose: v })))) : T(v) + DIFF_U[k]}<small>${s}</small></button>`; return `<div class="ai-w"><p>${DIFF_Q[k]}</p><div class="ai-two">${b(d.ai, 'AI가 읽은 값')}${b(d.ph, '폰이 읽은 값')}</div></div>`; }).join('');

  /* ── 닫기: 사진·편 사진·읽은 결과 모두 비움 ── */
  function closeAll() {
    L.readT.forEach(clearTimeout); L.readT = []; L.run = (L.run || 0) + 1; camStop(); dropPhoto();
    if (L.warp) { L.warp.width = L.warp.height = 0; L.warp = null; }
    if (L.rx || L.op) stat(false);   /* 넣지 않고 닫음 */
    L.rx = null; L.op = null; L.step = null; L.busy = false; draw();
  }
  function back() {
    if (!isOpen()) return false;
    if (ov.querySelector('.rx-zoom')) { ov.querySelector('.rx-zoom').remove(); return true; }
    if (L.step === 'crop' && document.getElementById('rxAiSheet')) { closeAiSheet(); return true; }
    if (L.step === 'aicrop') { aiSendOpen(); return true; }
    if (L.step === 'consent' || L.step === 'rx' || L.step === 'op' || L.step === 'aiask' || L.step === 'aisend') closeSheetAnim(closeAll); else closeAll();
    return true;
  }
  window.rxBack = back;

  /* ── 토스트 (되돌리기 5초) — 앱 토스트 모양 그대로, 이 층에 따로 ── */
  function toast(msg, undo) {
    L.toastT.forEach(clearTimeout); L.toastT = []; mount();
    tst.innerHTML = `<div class="toast ${undo ? 'has-go' : ''}" role="status"><span>${T(msg)}</span>${undo ? '<button class="toast-go" data-act="rx-undo">되돌리기</button><span class="rx-tbar"></span>' : ''}</div>`;
    L.toastT.push(setTimeout(() => { const t = tst.firstChild; if (t) t.classList.add('leaving'); L.toastT.push(setTimeout(() => { tst.innerHTML = ''; if (undo) L.snap = null; }, 400)); }, undo ? 5000 : 3200));
  }

  /* ── 동의 (0041 consents): 사람마다 한 번, 문구 버전이 바뀌면 다시. 실사용은 서버에 남긴 뒤에만 촬영으로 ── */
  const CONSENT_V = '2026-12-01';   /* 동의 화면 문구를 바꾸면 이 값을 바꿔요 → 모두에게 다시 물어요 */
  const who_ = () => (AS() && AS().memberId) || 'demo';
  function goCam() { L.step = 'cam'; draw(); camStart(); engine().catch(() => { }); }   /* 찍는 동안 도구를 미리 받아 둬요 */
  async function rxOpen() {
    mount(); L.c1 = L.c2 = false; aiCheck();
    if (L.consent !== who_() && LIVE()) { try { if (await DB.rxConsentHas(CONSENT_V)) L.consent = who_(); } catch (e) { } }
    L.step = L.consent === who_() ? 'cam' : 'consent'; draw(); if (L.step === 'cam') { camStart(); engine().catch(() => { }); }
  }
  async function consentOk() {
    if (!(L.c1 && L.c2) || L.busy) return;
    if (LIVE()) {
      L.busy = true; ov.innerHTML = vConsent(); ov.querySelectorAll('.rx-sheet,.rx-dim').forEach(x => x.classList.add('still'));
      const ok = await DB.rxConsentSave(CONSENT_V); L.busy = false;
      if (!ok) { ov.innerHTML = vConsent(); ov.querySelectorAll('.rx-sheet,.rx-dim').forEach(x => x.classList.add('still')); toast('동의를 남기지 못했어요. 인터넷을 확인하고 다시 눌러 주세요'); return; }
    }
    L.consent = who_(); closeSheetAnim(goCam);
  }
  /* ── 읽기 통계 (0041 ocr_stats): 숫자만. 읽은 직후 값을 적어 두고, 넣을 때·닫을 때 한 번 비교해 남겨요 ── */
  function statStart() {
    L.statDone = false;
    if (L.rx) L.rx.items.forEach(it => { it._n0 = [it.dose, it.freq, it.days].join('|'); });
    if (L.op) L.op._n0 = L.op.items.length;
  }
  function stat(saved) {
    if (L.statDone || !LIVE()) return; L.statDone = true;
    const cl = n => Math.max(0, Math.min(50, n | 0)), ms = L.readMs ? Math.min(600000, L.readMs | 0) : null;
    let row;
    if (L.rx) { const its = L.rx.items, read = its.filter(i => i._n0 !== undefined);
      row = { kind: 'rx', items: cl(read.length), name_fixed: cl(its.filter(i => i.kind === 'name' && i.on && !i.removed && (i.choice || i.cat || i.typing)).length),
        num_fixed: cl(read.filter(i => [i.dose, i.freq, i.days].join('|') !== i._n0).length), dropped: cl(its.filter(i => !i.on || i.removed).length), saved: !!saved, read_ms: ms, engine: L.rx.engine === 'ai' ? 'ai' : 'phone' }; }
    else if (L.op) row = { kind: 'op', items: cl(L.op._n0 || L.op.items.length), name_fixed: 0, num_fixed: 0, dropped: cl(L.op.items.filter(i => !i.on).length), saved: !!saved, read_ms: ms };
    if (row) DB.ocrStat(row).catch(() => { });
  }
  /* ── 넣기 (5단계): 실사용은 서버가 저장했다고 답한 뒤에만 '넣었어요'. 되돌리기는 서버도 같이 되돌려요. ?demo 는 이 폰 화면에만 ── */
  const LIVE = () => typeof DEMO !== 'undefined' && !DEMO && typeof DB !== 'undefined' && !!(AS() && AS().room);
  function snapshot() {
    L.toastT.forEach(clearTimeout); L.toastT = []; if (tst) tst.innerHTML = '';   /* 앞 토스트의 되돌리기가 이번 것을 되돌리지 않게 */
    const S_ = AS(); L.snap = JSON.parse(JSON.stringify({ meds: S_.card.meds, tasks: S_.tasks, pt: S_.ptInfo || null, diary: S_.diary }));
    L.snap.srv = { card: false, tasks: [], pt: false, diary: null };   /* 서버에 실제로 저장한 것 */
  }
  function restoreLocal(s) { const S_ = AS(); S_.card.meds = s.meds; S_.tasks = s.tasks; if (s.pt) S_.ptInfo = s.pt; S_.diary = s.diary; }
  /* 저장한 것만 거꾸로: 넣은 일정 지우기, 카드·프로필은 예전 값으로, 일지는 새로 만든 편이면 지우고 있던 편이면 예전 글로 */
  async function undoServer(s) {
    const v = s.srv; if (!v || !LIVE()) return true; let ok = true;
    /* 카드는 찍어 둔 약 목록으로 바로 써요 — 기다리는 사이 실시간이 화면 카드를 넣은 뒤 값으로 다시 채울 수 있어요 */
    if (v.card) ok = (await DB.saveCard(Object.assign({}, AS().card, { meds: s.meds }))) && ok;
    for (const id of v.tasks) ok = (await DB.deleteTask(id)) && ok;
    if (v.pt && s.pt) ok = (await DB.saveProfile(s.pt, false)) && ok;
    if (v.diary) ok = (v.diary.made ? await DB.deleteDiary(v.diary.id) : !!(await DB.saveDiary(v.diary.old))) && ok;
    return ok;
  }
  async function undo() {
    const s = L.snap; if (!s) return; L.snap = null; L.fresh = [];
    restoreLocal(s); rerender();
    const ok = await undoServer(s); restoreLocal(s); rerender();   /* 기다리는 사이 실시간이 덮었으면 다시 */
    if (ok) toast('되돌렸어요');
    else { toast('되돌리지 못한 내용이 있어요. 인터넷을 확인해 주세요'); if (DB.reload) DB.reload(); }
  }
  /* 저장 실패: 화면을 넣기 전으로, 일부 저장된 것도 되돌리고, 확인 시트는 그대로 두어 다시 누를 수 있게 */
  async function failSave() {
    const s = L.snap; L.snap = null; if (s) { restoreLocal(s); await undoServer(s); restoreLocal(s); }
    L.busy = false; rerender(); redrawSheet(); toast('돌봄 카드에 넣지 못했어요. 인터넷을 확인하고 다시 눌러 주세요');
  }
  function markFresh(names, ms) { L.fresh = names; setTimeout(() => { L.fresh = []; rerender(); }, ms || 1800); }
  async function saveRx() {
    const R = L.rx, c = counts(); if (c.pend || L.busy) return; const S_ = AS(); snapshot();
    const batch = 'b' + Date.now(), meds = (S_.card.meds || []).slice(), have = n => meds.some(r => r && String(r[0]).trim() === n), fresh = [];
    const meta = (it, extra) => Object.assign({ src: 'rx', isNew: true, batch, rxDate: R.issued }, extra || {});
    for (const it of R.items) {
      if (!it.on || it.removed) continue;
      const nm = dispName(it); if (!nm) continue;
      /* 있던 약: 줄은 늘리지 않고, 종류를 골랐으면 그 줄 숨은 정보에 종류만 더해요 */
      if (it.chg === 'new') {
        const i = meds.findIndex(r => r && String(r[0]).trim() === it.famName);
        if (i >= 0) {
          const r = meds[i].slice(); r[0] = nm; r[1] = chgSub(it, r[1], R);
          r[2] = Object.assign({}, r[2] || {}, { dose: it.dose, unit: it.unit || '', freq: num(it.freq), days: num(it.days), chgDate: R.issued }, it.cat ? { cat: it.cat, catText: it.catText || '' } : {});
          meds[i] = r; fresh.push(nm); continue;
        }   /* 그 줄이 앞에서 이미 바뀌었으면 아래에서 새 줄로 */
      }
      if (isOld(it) && it.chg !== 'new') {
        if (it.cat) { const i = meds.findIndex(r => r && String(r[0]).trim() === String(it.famName || it.name || nm).trim()); if (i >= 0) { const r = meds[i].slice(); r[2] = Object.assign({}, r[2] || {}, { cat: it.cat, catText: it.catText || '' }); meds[i] = r; } }
        continue;
      }
      const swapI = swapOn(it) === 'yes' ? meds.findIndex(r => r && String(r[0]).trim() === it.swapOld) : -1;
      if (!have(nm)) { const x = md(R.issued), was = swapI >= 0 ? ` · ${it.swapOld}에서 바뀜 (${R.issuedFound ? `${x.m}월 ${x.d}일 ` : ''}처방전)` : '';
        const nr = [nm, subOf(it) + was, meta(it, { dose: it.dose, unit: it.unit || '', freq: num(it.freq), days: num(it.days), cat: it.cat || '', catText: it.catText || '' })];
        if (swapI >= 0) meds[swapI] = nr; else meds.push(nr); fresh.push(nm); }
    }
    S_.card.meds = meds;
    const md_ = maxDays() || 28;
    let task = null;
    if (R.refill) { task = { id: 'rx-' + batch, l: '처방약 타 오기', s: `${md_}일치가 끝나는 날`, date: isoAdd(R.issued, md_), kind: 'med', pt: 1 }; S_.tasks = (S_.tasks || []).concat([task]); }
    if (LIVE()) {
      L.busy = true; redrawSheet(); const v = L.snap.srv;
      if (!(v.card = await DB.saveCard())) return failSave();
      if (task) { if (!(await DB.addTask(task))) return failSave(); v.tasks.push(task.id); }   /* addTask 가 서버 id 로 바꿔요 */
      L.busy = false; stat(true);
    }
    S_.cardOpen = 'meds'; S_.cardEdit = null;
    closeSheetAnim(() => { closeAll(); markFresh(fresh); rerender(); toast(`${c.cnt}가지를 돌봄 카드에 넣었어요`, true); });
  }
  function opAct(act, el, id) {
    const O = L.op; if (!O) return;
    if (act === 'rx-olost') {
      const l = O.lost.find(x => x.id === id), k = +el.dataset.v; if (!l) return; O.lost = O.lost.filter(x => x !== l);
      if (k) { const n = RxParse.parseOp(`${k}${l.u} 후`, {}, O.issued).next[0]; let v = O.visits.find(x => x.label === n.label);
        if (!v) O.visits.push(v = { id: 'n' + (++O.n), label: n.label, date: n.date, dept: l.dept, on: false });
        if (!visitDup(O, v)) { O.visits.forEach(x => { x.on = x === v; }); } }
      O.edited = false; opSync(O); redrawSheet(); return;
    }
    if (act === 'rx-ovisit') { O.visits.forEach(v => { v.on = v.id === id ? !v.on : false; }); O.edited = false; opSync(O); redrawSheet(); return; }   /* 다음 진료는 하나만 */
    const it = O.items.find(x => x.id === id); if (!it) return;
    if (act === 'rx-otog') it.on = !it.on;
    else if (act === 'rx-owords') it.open = !it.open;
    else if (act === 'rx-oword') { const w = it.words && it.words[+el.dataset.i]; if (w) w.on = !w.on; it.on = !!(it.words && it.words.some(x => x.on)); }
    else if (act === 'rx-omv') { const was = it.mv; O.items.forEach(x => { x.mv = false; }); it.mv = !was; if (it.mv) it.open = false; }   /* 띠는 한 번에 하나만 */
    else if (act === 'rx-oout') { it.on = false; it.mv = false; }
    else if (act === 'rx-okeep') { it.flag = null; it.open = false; if (it.words && it.words.every(w => w.on)) it.words = null; }
    else if (act === 'rx-omove') { const to = el.dataset.to || (it.flag ? it.flag.to : 'note'); it.mv = false; opMove(O, it, to); }
    else if (act === 'rx-osplit') {
      const ws = it.words || it.text.split(' ').map((w, i) => ({ w, on: true, dx: !!(it.dxw && it.dxw[i]) }));
      const dxT = ws.filter(w => w.dx).map(w => w.w).join(' '), rest = ws.filter(w => !w.dx);
      const nw = { id: 'o' + (++O.n), sec: 'dx', text: dxT, code: it.dxCode, name: it.dxName, box: it.box, paper: it.paper, on: true, open: false, mv: false, words: null };
      const at = O.items.filter(x => x.sec === 'dx').pop(); O.items.splice(at ? O.items.indexOf(at) + 1 : 0, 0, nw);
      it.text = rest.map(w => w.w).join(' '); it.words = rest.some(w => !w.on) ? rest.map(w => ({ w: w.w, on: w.on, dx: false })) : null;
      it.flag = null; it.open = false; it.dxw = null; it.code = null; it.on = !!it.text; if (!it.text) O.items.splice(O.items.indexOf(it), 1);
    }
    O.edited = false; opSync(O); redrawSheet();
  }
  /* 구역 옮기기: 병명으로 가면 코드를 다시 찾고, 다음 진료로 가면 ‘8주 후’ 같은 날짜 칩을 만들어요 */
  function opMove(O, it, to) {
    const from = it.sec; it.sec = to; it.flag = null; it.open = false; it.words = null;
    if (to === 'dx') { const h = it.dxCode ? { code: it.dxCode, name: it.dxName } : (it.code ? { code: it.code, name: it.name } : RxParse.kcdInLine(it.text, ENG.kcd) || RxParse.kcdByName(it.text, ENG.kcd, false)); if (h) { it.code = h.code; it.name = h.name; } it.on = true; }
    else { if (from === 'dx') it.code = null; it.on = to !== 'plan'; }
    if (it.on && opDup(O, it)) it.on = false;
    if (to === 'plan') { const nx = RxParse.parseOp(it.text, {}, O.issued).next; nx.forEach(n => { if (!O.visits.some(v => v.label === n.label)) O.visits.push({ id: 'n' + (++O.n), label: n.label, date: n.date, on: false }); });
      if (!O.visits.some(v => v.on || visitDup(O, v)) && O.visits.length) O.visits[0].on = true; }
  }
  async function saveOp() {
    const O = L.op, S_ = AS(); if (!opReady(O) || L.busy) return;
    const pv = parseVisit(O.visit), dept = deptOf(O.visit) || '진료';
    const para = '[소견서 정리] ' + [O.diag.trim() && '진단: ' + O.diag.trim(), O.visit.trim() && '다음 진료: ' + O.visit.trim(), O.note.trim() && '주의할 점: ' + O.note.trim()].filter(Boolean).join(' · ');
    const who = me(), day = today(), mine0 = (S_.diary || []).find(x => x.d === day && (x.mine || x.by === who));
    const body = (mine0 && mine0.text ? mine0.text + '\n\n' : '') + para;
    const dx = O.diag.trim() && S_.ptInfo ? [S_.ptInfo.dx, O.diag.trim()].filter(Boolean).join(', ') : null;
    /* 서버 칸 길이(간병일지 500자·프로필 진단 200자)를 넘으면 넣기 전에 알려 드려요 */
    if (body.length > 500) { toast(`간병일지는 500자까지예요. 주의할 점을 ${body.length - 500}자 줄여 주세요.`); return; }
    if (dx && dx.length > 200) { toast(`프로필 진단 칸은 200자까지예요. 진단을 ${dx.length - 200}자 줄여 주세요.`); return; }
    snapshot();
    const old = mine0 ? JSON.parse(JSON.stringify(mine0)) : null;
    if (dx) S_.ptInfo.dx = dx;
    let task = null;
    if (pv) { const iy = Number(O.issued.slice(0, 4)), mk = y => `${y}-${String(pv.m).padStart(2, '0')}-${String(pv.d).padStart(2, '0')}`, date = mk(iy) < O.issued ? mk(iy + 1) : mk(iy);
      task = { id: 'rx-op-' + Date.now(), l: dept, s: '소견서에서 옮김', date, kind: 'hosp', pt: 1 }; S_.tasks = (S_.tasks || []).concat([task]); }
    const ds = (S_.diary || []).slice(); let rec = ds.find(x => x.d === day && (x.mine || x.by === who));
    if (rec) { rec.text = body; rec.at = Date.now(); } else { rec = { d: day, by: who, text: para, at: Date.now(), mine: true }; ds.push(rec); }
    S_.diary = ds;
    if (LIVE()) {
      L.busy = true; redrawSheet(); const v = L.snap.srv;
      /* 진단을 프로필에 넣을 때 프로필 건강 칸 동의도 같이 채워요(rx-design §10, 처방전 동의의 건강정보 항목) */
      if (dx) { const first = !S_.ptInfo.consent; if (!(v.pt = await DB.saveProfile(S_.ptInfo, first))) return failSave(); if (first) S_.ptInfo.consent = true; }
      if (task) { if (!(await DB.addTask(task))) return failSave(); v.tasks.push(task.id); }
      const r = await DB.saveDiary(rec); if (!r) return failSave();
      rec.id = r.id; v.diary = { made: !old, id: r.id, old };
      L.busy = false; stat(true);
    }
    S_.cardOpen = null;
    closeSheetAnim(() => { closeAll(); L.fresh = ['@ticket']; setTimeout(() => { L.fresh = []; rerender(); }, 1600);
      rerender(); toast('소견서 내용을 카드에 넣었어요', true);
      setTimeout(() => { const s = document.querySelector('#app .scroll'); if (s) s.scrollTo({ top: 9999, behavior: 'smooth' }); }, 60); });
  }

  /* ── 돌봄 카드: 새 약 띠(시안 5번)·'새 약' 꼬리표·방금 넣은 줄 ── */
  const seen = () => { try { return localStorage.getItem('rxSeen') || ''; } catch (e) { return ''; } };
  function latestBatch() {
    let b = null; for (const r of cardMeds()) { const m = r[2]; if (m && m.src === 'rx' && m.isNew && m.batch && (!b || m.batch > b.batch)) b = m; } return b;
  }
  const _vCard = window.vCard;
  if (_vCard) window.vCard = function () {
    const h = _vCard.apply(this, arguments); const S = AS(); if (!S || S.ptProf) return h;
    const tp = document.createElement('template'); tp.innerHTML = h; const c = tp.content;
    c.querySelectorAll('.zc-sc, .sc-btn').forEach(btn => { btn.dataset.act = 'rx-open'; });   /* 12-05 약 칸 맨 위 버튼으로 되돌림 */
    if (L.fresh.includes('@ticket')) { const tk = c.querySelector('.z-ticket'); if (tk) tk.classList.add('rx-fresh'); }
    const p = c.querySelector('.z-panel');
    if (p && S.cardOpen === 'meds' && !S.cardEdit) {
      const lb = latestBatch(), show = lb && lb.batch !== seen();
      if (show) {
        const n = cardMeds().filter(r => r[2] && r[2].batch === lb.batch).length, x = md(lb.rxDate);
        const ban = `<div class="rx-ban"><span><b>${x.m}월 ${x.d}일 처방전</b>에서<br>새 약 ${n}가지가 들어왔어요</span><button data-act="rx-seen" data-v="${T(lb.batch)}">확인했어요</button></div>`;
        const hd = [...p.children].find(e => !e.classList.contains('li') && /약/.test(e.textContent) && e.textContent.length < 40);
        (hd ? hd : p.firstElementChild || p).insertAdjacentHTML(hd ? 'afterend' : 'afterbegin', ban);
      }
      const rows = cardMeds();
      p.querySelectorAll('.li').forEach(li => {
        const nm = (li.firstElementChild && li.firstElementChild.textContent || '').trim(), r = rows.find(x => String(x[0]).trim() === nm), m = r && r[2];
        if (show && m && m.isNew && m.batch === lb.batch && li.firstElementChild) li.firstElementChild.insertAdjacentHTML('beforeend', '<i class="rx-new">새 약</i>');
        if (L.fresh.includes(nm)) li.classList.add('rx-fresh');
      });
    }
    return tp.innerHTML;
  };

  /* ── 누름 (앞단에서 받아 앱 다른 핸들러로 안 넘김) ── */
  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('[data-act]'); if (!el) return;
    const a = el.dataset.act; if (!a || a.slice(0, 3) !== 'rx-') return;
    if (el.closest('.rx-zoom') && a === 'rx-zoomclose' && e.target.closest('[data-stop]') && !e.target.closest('button')) return;
    e.stopPropagation(); e.preventDefault(); if (el.disabled) return;
    const id = el.dataset.id, it = id && L.rx ? L.rx.items.find(i => i.id === id) : null;
    switch (a) {
      case 'rx-open': rxOpen(); break;
      case 'rx-close': back(); break;
      case 'rx-c1': L.c1 = !L.c1; ov.innerHTML = vConsent(); ov.querySelector('.rx-sheet').classList.add('still'); ov.querySelector('.rx-dim').classList.add('still'); break;
      case 'rx-c2': L.c2 = !L.c2; ov.innerHTML = vConsent(); ov.querySelector('.rx-sheet').classList.add('still'); ov.querySelector('.rx-dim').classList.add('still'); break;
      case 'rx-consent-ok': consentOk(); break;
      case 'rx-type': L.type = el.dataset.v; ov.querySelectorAll('.rx-seg button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.v === L.type))); aiRefresh(); break;
      case 'rx-shoot': shoot(); break;
      case 'rx-retake': L.run = (L.run || 0) + 1; dropPhoto(); if (L.warp) { L.warp.width = L.warp.height = 0; L.warp = null; } L.rx = L.op = null; L.step = 'cam'; draw(); camStart(); break;
      case 'rx-read': startRead(); break;
      case 'rx-ai-ask': aiAskOpen(); break;
      case 'rx-ai-c': L.ac = !L.ac; aiAskDraw(); break;
      case 'rx-ai-yes': aiYes(); break;
      case 'rx-ai-no': aiNo(); break;
      case 'rx-ai-off': aiOff(); break;
      case 'rx-ai-k': if (L.ai) { const k = el.dataset.v; L.ai[k] = !L.ai[k]; aiSendDraw(); } break;
      case 'rx-ai-fix': if (L.ai) { L.step = 'aicrop'; draw(); } break;
      case 'rx-ai-cropok': aiSendOpen(); break;
      case 'rx-ai-send': aiSend(); break;
      case 'rx-ai-phone': aiPhone(); break;
      case 'rx-dosefix': if (it) { it.dose = el.dataset.v; it.sub = subOf(it); redrawSheet(); } break;
      case 'rx-ai-num': if (it && it.diff && it.diff[el.dataset.k]) { it[el.dataset.k] = el.dataset.v; delete it.diff[el.dataset.k]; if (el.dataset.k === 'freq') { it.freqManual = true; it.freqHot = false; } it.sub = subOf(it); redrawSheet(); } break;
      case 'rx-tog': if (it) { it.on = !it.on; redrawSheet(); } break;
      case 'rx-refill': L.rx.refill = !L.rx.refill; redrawSheet(); break;
      case 'rx-pick': if (it && el.dataset.v) { it.choice = el.dataset.v; it.typing = false; it.existing = el.dataset.fam === '1'; it.famName = ''; it.chg = ''; if (it.existing) { linkRow(it, it.choice, it.read); it.choice = it.famName; } else linkPicked(it); redrawSheet(); } break;
      case 'rx-mg': if (it && it.mg) { it.mg.sel = el.dataset.v; redrawSheet(); } break;
      case 'rx-mgset': if (it && it.mg) { it.mg.sel = el.dataset.v; it.choice = it.mg.name + ' ' + el.dataset.v; it.existing = false; it.famName = ''; it.chg = ''; linkPicked(it); redrawSheet(); } break;
      case 'rx-unpick': if (it) { it.choice = null; it.existing = false; it.famName = ''; it.chg = ''; redrawSheet(); } break;
      case 'rx-time': if (it) { ensureUse(it); const v = el.dataset.v; it.times = it.times.includes(v) ? it.times.filter(x => x !== v) : TIMES.filter(t => it.times.includes(t) || t === v); syncFreq(it); it.usage = useText(it); it.useRx = false; it.sub = subOf(it); redrawSheet(); } break;
      case 'rx-meal': if (it) { ensureUse(it); const v = el.dataset.v; it.meal = it.meal === v ? '' : v; it.usage = useText(it); it.useRx = false; it.sub = subOf(it); redrawSheet(); } break;
      case 'rx-chg': if (it) { if (el.dataset.v) chgPick(it, el.dataset.v); else { it.chg = ''; it.chgUse = false; } redrawSheet(); } break;
      case 'rx-swap': if (it) { swapPick(it, el.dataset.v || ''); redrawSheet(); } break;
      case 'rx-chgmg': if (it) { it.chgSel = el.dataset.v; redrawSheet(); } break;
      case 'rx-typeon': if (it) { it.typing = !it.typing; if (it.typing) it.choice = null; redrawSheet(); setTimeout(() => { const i = document.getElementById('rxTypeIn'); if (i) i.focus(); }, 30); } break;
      case 'rx-zoom': if (!ov.querySelector('.rx-zoom')) { ov.insertAdjacentHTML('beforeend', vZoom(it)); fillStrip(it); focusFirst(); } break;
      case 'rx-zoomclose': { const z = ov.querySelector('.rx-zoom'); if (z) z.remove(); break; }
      case 'rx-save': saveRx(); break;
      case 'rx-chip-add': {
        const R = L.rx, c = R && R.chips.find(x => x.id === id); if (!c) break;
        const mine = R.items.find(x => x.fromChip === c.id);
        if (mine) R.items = R.items.filter(x => x !== mine);
        else if (!chipInList(R, c)) {
          /* 사전에 있는 칩은 사람이 그 이름(칩에 보인 이름)을 고른 것 → 사전 이름으로 넣어요 */
          const it2 = rowToItem({ read: c.dict ? c.label : c.read, dose: c.dose, freq: c.freq, days: c.days, usage: '', conf: c.dict ? 95 : c.conf, box: c.box }, 'x' + (++R.n));
          it2.fromChip = c.id; it2.flash = true; if (!R.items.length) R.refill = true; R.items.push(it2);
          setTimeout(() => { it2.flash = false; }, 1500);
        }
        redrawSheet(); break;
      }
      /* F-3 카드 */
      case 'rx-cat': if (it) { it.cat = it.cat === el.dataset.v ? '' : el.dataset.v; redrawSheet(); } break;
      case 'rx-edit': if (it) { const was = it.open; L.rx.items.forEach(i => { i.open = false; }); it.open = !was; redrawSheet(); if (it.open) setTimeout(() => { const c = document.getElementById('rxCard_' + it.id); if (c) c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 30); } break;
      case 'rx-jk': if (it && it.junk) {
        it.jk = el.dataset.v === 'yes' ? 'yes' : 'no'; it.on = it.jk === 'yes'; it.removed = false; it.open = it.on;
        if (it.on) L.rx.items.forEach(i => { if (i !== it) i.open = false; }); redrawSheet();
        if (it.on) setTimeout(() => { const c = document.getElementById('rxCard_' + it.id); if (c) c.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 30);
      } break;
      case 'rx-jkopen': L.rx.jkOpen = true; redrawSheet(); break;
      case 'rx-del': if (it) { if (it.junk) it.jk = 'no'; else it.removed = true; it.on = false; it.open = false; redrawSheet(); } break;
      case 'rx-restore': if (it) { it.removed = false; it.on = true; redrawSheet(); } break;
      case 'rx-filter': if (L.rx) { L.rx.filter = el.dataset.v || ''; redrawSheet(); } break;
      case 'rx-add-item': {
        const R = L.rx; if (!R) break; R.items.forEach(i => { i.open = false; });
        const it2 = { id: 'x' + (++R.n), kind: 'name', on: true, read: '', cands: [], choice: null, typing: false, typed: '', dose: '', freq: '', days: '', usage: '', sub: '', open: true, flash: true, manual: true };
        if (!R.items.length) R.refill = true; R.items.push(it2); R.filter = ''; setTimeout(() => { it2.flash = false; }, 1500);
        redrawSheet(); setTimeout(() => { const c = document.getElementById('rxCard_' + it2.id); if (c) { c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); const i = c.querySelector('[data-edit="name"]'); if (i) try { i.focus({ preventScroll: true }); } catch (e) { } } }, 40); break;
      }
      case 'rx-chip-type': {
        const R = L.rx; if (!R) break;
        const it2 = { id: 'x' + (++R.n), kind: 'name', on: true, read: '', cands: [], choice: null, typing: true, typed: '', dose: '', freq: '', days: '', usage: '', sub: '', flash: true };
        if (!R.items.length) R.refill = true; R.items.push(it2); setTimeout(() => { it2.flash = false; }, 1500);
        redrawSheet(); setTimeout(() => { const i = document.getElementById('rxTypeIn'); if (i) i.focus(); }, 30); break;
      }
      /* 소견서 문장 칩 (12-02 시안 1+3+4) */
      case 'rx-otog': case 'rx-owords': case 'rx-oword': case 'rx-omv': case 'rx-oout': case 'rx-okeep': case 'rx-omove': case 'rx-osplit': case 'rx-olost': case 'rx-ovisit': opAct(a, el, id); break;
      case 'rx-opsave': saveOp(); break;
      case 'rx-undo': L.toastT.forEach(clearTimeout); tst.innerHTML = ''; undo(); break;
      case 'rx-seen': try { localStorage.setItem('rxSeen', el.dataset.v || ''); } catch (x) { } rerender(); break;
    }
  }, true);

  /* 입력: 다시 그리지 않고 그 칸만 고쳐요(커서 그대로) */
  document.addEventListener('input', e => {
    const t = e.target; if (!layer || !layer.contains(t)) return;
    if (t.id === 'rxTypeIn') {
      const it = L.rx.items.find(i => i.id === t.dataset.id); if (!it) return; it.typed = t.value;
      const q = t.value.replace(/\s/g, ''), box = document.getElementById('rxSugg');
      if (box) box.innerHTML = q.length >= 2 ? suggHTML(it, q) : '';
    } else if (t.dataset.num) {
      const it = L.rx.items.find(i => i.id === t.dataset.id); if (!it) return; it[t.dataset.num] = t.value; if (it.diff) delete it.diff[t.dataset.num];
      if (t.dataset.num === 'freq') { it.freqManual = true; it.freqHot = false; }   /* 직접 고친 하루 횟수가 우선 */
      const b = badOf(it), wrap = t.closest('.rx-num');
      wrap.querySelectorAll('.rx-nums input').forEach(inp => { const bad = b.includes(inp.dataset.num); inp.closest('label').classList.toggle('bad', bad); inp.setAttribute('aria-invalid', String(bad)); });
      const w = document.getElementById('rxW_' + it.id); if (w) { w.className = 'rx-warn ' + (b.length ? '' : 'ok'); w.textContent = warnText(it); }
      const gb = document.getElementById('rxG_' + it.id); if (gb) gb.innerHTML = guessHTML(it);
      const sb = layer.querySelector(`[data-sub="${it.id}"]`); if (sb) sb.innerHTML = subIn(it);   /* 위에 적힌 1회량·횟수도 바로 같이 */
      refreshRxFoot();
    } else if (t.dataset.edit && L.rx) {
      /* F-3 펼친 카드: 다시 그리지 않고 값만(커서 그대로) — 이름은 카드 제목도 같이 */
      const it = L.rx.items.find(i => i.id === t.dataset.id); if (!it) return; const v = t.value;
      if (t.dataset.edit === 'name') {
        if (it.kind === 'name') { it.choice = v.trim() || null; } else it.name = v;
        const P = window.RxParse, fam = cardMeds().map(x => String(x[0]).trim());
        if (P && v.trim().length >= 2) { const m = P.matchName(v, fam, ENG.dict, 95); it.existing = !!(m.sure && m.existing); it.famName = ''; it.chg = ''; if (it.existing) linkRow(it, m.value, v); if (m.sure && !m.existing) it.prod = P.pretty(m.prod || v); }
        const tt = document.getElementById('rxCT_' + it.id); if (tt) tt.textContent = dispName(it) || '약 이름을 써 주세요';
      } else if (t.dataset.edit === 'usage') { it.usage = v; it.sub = subOf(it); }
      else if (t.dataset.edit === 'cattext') { it.catText = v; const tt = document.getElementById('rxCT_' + it.id); if (tt && it.kind === 'name' && !it.choice) tt.textContent = dispName(it); }
      refreshRxFoot();
    } else if (t.dataset.op) { L.op[t.dataset.op] = t.value; L.op.edited = true; refreshOpPrev(); }
  }, true);
  /* '직접 쓰기'에서 고른 것이 없으면 쓴 그대로 — 엔터로 정하기 */
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isOpen()) { e.preventDefault(); e.stopPropagation(); back(); return; }
    const t = e.target; if (t && t.id === 'rxTypeIn' && e.key === 'Enter' && t.value.trim().length >= 2) {
      const it = L.rx.items.find(i => i.id === t.dataset.id); if (it) { it.choice = t.value.trim(); it.typing = false; it.existing = false; it.famName = ''; it.chg = ''; linkPicked(it); redrawSheet(); }
    }
  }, true);
  document.addEventListener('change', e => { if (e.target && e.target.id === 'rxFile') { pickFile(e.target.files && e.target.files[0]); e.target.value = ''; } }, true);
  /* 앱이 뒤로 숨으면 카메라 끄기 */
  document.addEventListener('visibilitychange', () => { if (document.hidden && L.step === 'cam') camStop(); else if (!document.hidden && L.step === 'cam') camStart(); });
})();
