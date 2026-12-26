/* 곁에 — 처방전·소견서: 사진 반듯하게 펴기 (rx-design.md §3)
   사용자가 맞춘 모서리 4점으로 원근 보정 → 회색조 → 대비 늘리기 → (선택) 고르지 않은 빛에 강한 이진화.
   모두 이 폰 메모리 안에서만. 결과는 캔버스(글자 읽기 도구에 바로 넘김). */
(function (root) {
  'use strict';
  /* 8x8 연립방정식 (가우스 소거) */
  function solve(A, b) {
    const n = b.length;
    for (let i = 0; i < n; i++) {
      let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
      [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
      const d = A[i][i] || 1e-12;
      for (let r = i + 1; r < n; r++) { const f = A[r][i] / d; if (!f) continue; for (let c = i; c < n; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; }
    }
    const x = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c]; x[i] = s / (A[i][i] || 1e-12); }
    return x;
  }
  /* 펴진 그림 좌표(u,v) → 원래 사진 좌표(x,y) 로 가는 변환 */
  function homography(dst, src) {
    const A = [], b = [];
    for (let i = 0; i < 4; i++) {
      const [u, v] = dst[i], [x, y] = src[i];
      A.push([u, v, 1, 0, 0, 0, -u * x, -v * x]); b.push(x);
      A.push([0, 0, 0, u, v, 1, -u * y, -v * y]); b.push(y);
    }
    const h = solve(A, b); h.push(1); return h;
  }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  /**
   * img: HTMLImageElement|HTMLCanvasElement (원래 크기), pts: 정규화 모서리 [[x,y]×4] (왼위·오위·오아래·왼아래)
   * opt.maxSide: 펴진 그림 긴 변(기본 1800), opt.binarize: true면 이진화
   * 돌려주는 것: { canvas, w, h, ms }
   */
  function warp(img, pts, opt) {
    opt = opt || {}; const t0 = Date.now();
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    /* 원본이 아주 크면 메모리 아끼려고 긴 변 3000px 로 */
    const sc = Math.min(1, 3000 / Math.max(iw, ih)), sw = Math.round(iw * sc), sh = Math.round(ih * sc);
    const sCan = document.createElement('canvas'); sCan.width = sw; sCan.height = sh;
    const sg = sCan.getContext('2d', { willReadFrequently: true }); sg.drawImage(img, 0, 0, sw, sh);
    const sData = sg.getImageData(0, 0, sw, sh).data;
    const P = pts.map(p => [p[0] * sw, p[1] * sh]);
    let W = (dist(P[0], P[1]) + dist(P[3], P[2])) / 2, H = (dist(P[0], P[3]) + dist(P[1], P[2])) / 2;
    const k = (opt.maxSide || 1800) / Math.max(W, H); W = Math.max(8, Math.round(W * k)); H = Math.max(8, Math.round(H * k));
    const h = homography([[0, 0], [W - 1, 0], [W - 1, H - 1], [0, H - 1]], P);
    const gray = new Uint8ClampedArray(W * H);
    for (let v = 0; v < H; v++) {
      for (let u = 0; u < W; u++) {
        const den = h[6] * u + h[7] * v + 1, x = (h[0] * u + h[1] * v + h[2]) / den, y = (h[3] * u + h[4] * v + h[5]) / den;
        let g = 255;
        if (x >= 0 && y >= 0 && x < sw - 1 && y < sh - 1) {
          const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, i = (y0 * sw + x0) * 4, j = i + sw * 4;
          const L = (o) => sData[o] * 0.299 + sData[o + 1] * 0.587 + sData[o + 2] * 0.114;
          g = (L(i) * (1 - fx) + L(i + 4) * fx) * (1 - fy) + (L(j) * (1 - fx) + L(j + 4) * fx) * fy;
        }
        gray[v * W + u] = g;
      }
    }
    sCan.width = sCan.height = 0;   /* 원본 사본 메모리 바로 비우기 */
    /* 그늘 지우기(12-27): 종이 밝기를 자리마다 재서 고르게 펴요 */
    if (opt.flat) flatten(gray, W, H);
    const noise = opt.denoise ? noiseOf(gray, W, H) : 0;
    if (opt.denoise && noise >= (opt.noiseMin || 0)) smooth(gray, W, H, opt.denoise);
    /* 잡티 줄이기: 3×3 가운데값(점 잡음이 글자로 읽히지 않게) */
    if (opt.median) {
      const src2 = gray.slice(), a = new Uint8Array(9);
      for (let v = 1; v < H - 1; v++) for (let u = 1; u < W - 1; u++) {
        let n = 0; for (let dy = -1; dy <= 1; dy++) { const o = (v + dy) * W + u; a[n++] = src2[o - 1]; a[n++] = src2[o]; a[n++] = src2[o + 1]; }
        for (let i = 1; i < 9; i++) { const x = a[i]; let j = i - 1; while (j >= 0 && a[j] > x) { a[j + 1] = a[j]; j--; } a[j + 1] = x; }
        gray[v * W + u] = a[4];
      }
    }
    /* 대비 늘리기: 아래·위 1% 를 잘라 0~255 로 */
    const hist = new Uint32Array(256); for (let i = 0; i < gray.length; i++) hist[gray[i]]++;
    let lo = 0, hi = 255, acc = 0; const cut = gray.length * 0.01;
    for (; lo < 255; lo++) { acc += hist[lo]; if (acc > cut) break; }
    acc = 0; for (; hi > 0; hi--) { acc += hist[hi]; if (acc > cut) break; }
    const span = Math.max(1, hi - lo);
    for (let i = 0; i < gray.length; i++) gray[i] = (gray[i] - lo) * 255 / span;
    let out = gray;
    if (opt.binarize) out = adaptive(gray, W, H, opt.win || 51, opt.k || 0.08);
    const can = document.createElement('canvas'); can.width = W; can.height = H;
    const g2 = can.getContext('2d'), id = g2.createImageData(W, H), d = id.data;
    for (let i = 0, o = 0; i < out.length; i++, o += 4) { d[o] = d[o + 1] = d[o + 2] = out[i]; d[o + 3] = 255; }
    g2.putImageData(id, 0, 0);
    return { canvas: can, w: W, h: H, noise, ms: Date.now() - t0 };
  }
  /* 종이 밝기 지도: 1/4 로 줄인 그림에서 '넓히고 다시 좁히기'(글자는 메워지고 그늘 경계는 제자리에 남아요) → 살짝 번지게 → 그 밝기로 나누기.
     칸 평균으로 재면 손 그림자처럼 경계가 뚜렷한 그늘에서 경계 옆에 검은 띠가 생겨 글자를 덮어요 */
  function flatten(g, W, H) {
    const B = 4, bw = Math.ceil(W / B), bh = Math.ceil(H / B), R = 6; let m = new Float32Array(bw * bh);
    for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) { let t = 0, n = 0; for (let y = j * B; y < Math.min(H, (j + 1) * B); y++) for (let x = i * B; x < Math.min(W, (i + 1) * B); x++) { t += g[y * W + x]; n++; } m[j * bw + i] = t / n; }
    const run = (src, r, fn, z, end) => { const line = (s0, step, n, out) => { for (let i = 0; i < n; i++) { let v = z; for (let k = Math.max(0, i - r); k <= Math.min(n - 1, i + r); k++) v = fn(v, s0[out.o + k * step]); out.d[out.o + i * step] = end ? end(v, Math.min(n - 1, i + r) - Math.max(0, i - r) + 1) : v; } };
      const h = new Float32Array(src.length), q = new Float32Array(src.length); for (let j = 0; j < bh; j++) line(src, 1, bw, { d: h, o: j * bw }); for (let i = 0; i < bw; i++) line(h, bw, bh, { d: q, o: i }); return q; };
    m = run(m, R, (p, c) => p > c ? p : c, 0); m = run(m, R, (p, c) => p < c ? p : c, 255); const bg = run(m, 1, (p, c) => p + c, 0, (v, n) => v / n);
    /* 빛이 고른 사진은 건드리지 않아요(깨끗한 사진은 그대로 읽는 게 가장 잘 맞았어요) */
    const o = Float32Array.from(bg).sort(), hi = o[Math.floor(o.length * 0.95)], lo = o[Math.floor(o.length * 0.05)]; if (hi - lo < hi * 0.05) return;
    for (let y = 0; y < H; y++) {
      const fy = Math.max(0, Math.min(bh - 1, (y + 0.5) / B - 0.5)), y0 = fy | 0, y1 = Math.min(bh - 1, y0 + 1), ty = fy - y0;
      for (let x = 0; x < W; x++) {
        const fx = Math.max(0, Math.min(bw - 1, (x + 0.5) / B - 0.5)), x0 = fx | 0, x1 = Math.min(bw - 1, x0 + 1), tx = fx - x0;
        const v = (bg[y0 * bw + x0] * (1 - tx) + bg[y0 * bw + x1] * tx) * (1 - ty) + (bg[y1 * bw + x0] * (1 - tx) + bg[y1 * bw + x1] * tx) * ty;
        g[y * W + x] = g[y * W + x] * 235 / Math.max(24, v);
      }
    }
  }
  /* 잡음 크기: 종이 부분(밝은 곳)에서 이웃과 얼마나 들쭉날쭉한지 */
  function noiseOf(g, W, H) {
    let s = 0, n = 0; for (let y = 2; y < H - 2; y += 3) for (let x = 2; x < W - 2; x += 3) { const i = y * W + x, c = g[i]; if (c < 170 || g[i - 2] < 170 || g[i + 2] < 170 || g[i - 2 * W] < 170 || g[i + 2 * W] < 170) continue; s += Math.abs(4 * c - g[i - 2] - g[i + 2] - g[i - 2 * W] - g[i + 2 * W]); n++; }
    return n ? s / n / 3.57 : 0;
  }
  /* 부드럽게: 5칸 가우시안(가로·세로). sig = 번짐 크기 */
  function smooth(g, W, H, sig) {
    const k = [0, 1, 2].map(i => Math.exp(-i * i / (2 * sig * sig))), z = k[0] + 2 * (k[1] + k[2]), a = k[0] / z, b = k[1] / z, c = k[2] / z, t = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = y * W, i = o + x; t[i] = g[i] * a + (g[o + Math.max(0, x - 1)] + g[o + Math.min(W - 1, x + 1)]) * b + (g[o + Math.max(0, x - 2)] + g[o + Math.min(W - 1, x + 2)]) * c; }
    for (let y = 0; y < H; y++) { const u1 = Math.max(0, y - 1) * W, u2 = Math.max(0, y - 2) * W, d1 = Math.min(H - 1, y + 1) * W, d2 = Math.min(H - 1, y + 2) * W, o = y * W; for (let x = 0; x < W; x++) g[o + x] = t[o + x] * a + (t[u1 + x] + t[d1 + x]) * b + (t[u2 + x] + t[d2 + x]) * c; }
  }
  /* 고르지 않은 빛에 강한 이진화: 주변 평균보다 k 만큼 어두우면 글자 (적분 영상으로 빠르게) */
  function adaptive(g, W, H, win, k) {
    const I = new Float64Array((W + 1) * (H + 1));
    for (let y = 1; y <= H; y++) { let row = 0; for (let x = 1; x <= W; x++) { row += g[(y - 1) * W + x - 1]; I[y * (W + 1) + x] = I[(y - 1) * (W + 1) + x] + row; } }
    const r = win >> 1, out = new Uint8ClampedArray(W * H);
    for (let y = 0; y < H; y++) {
      const y0 = Math.max(0, y - r), y1 = Math.min(H, y + r + 1);
      for (let x = 0; x < W; x++) {
        const x0 = Math.max(0, x - r), x1 = Math.min(W, x + r + 1), n = (x1 - x0) * (y1 - y0);
        const s = I[y1 * (W + 1) + x1] - I[y0 * (W + 1) + x1] - I[y1 * (W + 1) + x0] + I[y0 * (W + 1) + x0];
        out[y * W + x] = g[y * W + x] < (s / n) * (1 - k) ? 0 : 255;
      }
    }
    return out;
  }
  /* 펴진 그림에서 한 줄(글자 상자)만 잘라 '원본에서 보기'에 씀 */
  function cropStrip(canvas, box, pad) {
    pad = pad || 10; const x = Math.max(0, box.x0 - pad), y = Math.max(0, box.y0 - pad);
    const w = Math.min(canvas.width - x, box.x1 - box.x0 + pad * 2), h = Math.min(canvas.height - y, box.y1 - box.y0 + pad * 2);
    const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h);
    c.getContext('2d').drawImage(canvas, x, y, w, h, 0, 0, w, h); return c;
  }
  /* ── A. 남은 기울기 자동 보정: 줄마다 어두운 점이 몰리는 각도(가로 투영이 가장 뾰족한 각도)를 찾아 돌려요 ── */
  function grayOf(canvas) {
    const g = canvas.getContext('2d', { willReadFrequently: true }), d = g.getImageData(0, 0, canvas.width, canvas.height).data, out = new Uint8ClampedArray(canvas.width * canvas.height);
    for (let i = 0, o = 0; i < out.length; i++, o += 4) out[i] = d[o]; return out;
  }
  function skewAngle(canvas, maxDeg) {
    maxDeg = maxDeg || 4; const W = canvas.width, H = canvas.height, s = Math.min(1, 700 / W);
    const sw = Math.round(W * s), sh = Math.round(H * s), c = document.createElement('canvas'); c.width = sw; c.height = sh;
    c.getContext('2d').drawImage(canvas, 0, 0, sw, sh); const g = grayOf(c); c.width = c.height = 0;
    let sum = 0; for (let i = 0; i < g.length; i++) sum += g[i]; const thr = (sum / g.length) * 0.7;
    const xs = [], ys = []; for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) if (g[y * sw + x] < thr) { xs.push(x); ys.push(y); }
    if (xs.length < 200) return 0;
    let best = 0, bestScore = -1;
    for (let a = -maxDeg; a <= maxDeg + 1e-9; a += 0.2) {
      const r = a * Math.PI / 180, sn = Math.sin(r), cs = Math.cos(r), bins = new Float64Array(sh * 2 + 10);
      for (let i = 0; i < xs.length; i++) { const yy = Math.round(ys[i] * cs - xs[i] * sn) + sh; if (yy >= 0 && yy < bins.length) bins[yy]++; }
      let sc = 0; for (let i = 1; i < bins.length; i++) { const dd = bins[i] - bins[i - 1]; sc += dd * dd; }
      if (sc > bestScore) { bestScore = sc; best = a; }
    }
    return best;
  }
  function rotate(canvas, deg) {
    if (!deg || Math.abs(deg) < 0.15) return canvas;
    const W = canvas.width, H = canvas.height, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.translate(W / 2, H / 2); g.rotate(-deg * Math.PI / 180); g.drawImage(canvas, -W / 2, -H / 2);
    return c;
  }
  function deskew(canvas) { const a = skewAngle(canvas); return { canvas: rotate(canvas, a), angle: a }; }

  /* ── C. 표 선 지우기: 아주 긴 가로·세로 검은 줄을 흰색으로. 지운 선 위치는 칸 찾기(D)에 써요 ── */
  function removeLines(canvas, opt) {
    opt = opt || {}; const W = canvas.width, H = canvas.height, g = canvas.getContext('2d', { willReadFrequently: true }), id = g.getImageData(0, 0, W, H), d = id.data;
    const gray = new Uint8ClampedArray(W * H); let sum = 0; for (let i = 0, o = 0; i < gray.length; i++, o += 4) { gray[i] = d[o]; sum += d[o]; }
    const thr = Math.min(170, (sum / gray.length) * 0.75), dark = (i) => gray[i] < thr;
    const minH = Math.round(W * (opt.h || 0.12)), minV = Math.round(H * (opt.v || 0.045));
    const kill = new Uint8Array(W * H), hy = [], vx = [];
    for (let y = 0; y < H; y++) { let run = 0; for (let x = 0; x <= W; x++) { if (x < W && dark(y * W + x)) run++; else { if (run >= minH) { for (let k = x - run; k < x; k++) kill[y * W + k] = 1; hy.push(y); } run = 0; } } }
    for (let x = 0; x < W; x++) { let run = 0; for (let y = 0; y <= H; y++) { if (y < H && dark(y * W + x)) run++; else { if (run >= minV) { for (let k = y - run; k < y; k++) kill[k * W + x] = 1; vx.push({ x, y0: y - run, y1: y }); } run = 0; } } }
    /* 선 둘레 1픽셀까지 */
    for (let i = 0, o = 0; i < kill.length; i++, o += 4) {
      if (kill[i] || kill[i - 1] || kill[i + 1] || kill[i - W] || kill[i + W]) { d[o] = d[o + 1] = d[o + 2] = 255; }
    }
    g.putImageData(id, 0, 0);
    /* 가까운 선끼리 묶어 위치 하나로 */
    const group = (arr) => { const a = arr.slice().sort((p, q) => p - q), out = []; for (const v of a) { if (out.length && v - out[out.length - 1].last <= 6) { const o = out[out.length - 1]; o.sum += v; o.n++; o.last = v; } else out.push({ sum: v, n: 1, last: v }); } return out.map(o => Math.round(o.sum / o.n)); };
    const vxs = group(vx.map(v => v.x)), spans = vxs.map(x => { const ss = vx.filter(v => Math.abs(v.x - x) <= 6); return { x, y0: Math.min(...ss.map(v => v.y0)), y1: Math.max(...ss.map(v => v.y1)) }; });
    return { canvas, hLines: group(hy), vLines: spans };
  }
  root.RxWarp = { warp, homography, cropStrip, deskew, skewAngle, rotate, removeLines };
})(typeof window !== 'undefined' ? window : globalThis);
