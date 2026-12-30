// 梵鐘。原点=鐘の口の中心、y 上向き。口径 91cm、総高 164cm（和鐘・袈裟襷文、百八の乳）。撞座は ±x。
window.buildBell = (K, { big = true } = {}) => {
  const { T, V, lerp, clamp, smooth, noise, fbm, Acc, sculpt, canvas, tex, normalCanvas } = K, { PI, sin, cos, abs, hypot, exp, sqrt, min, max } = Math, TAU = 2 * PI;
  const G = new T.Group(); G.name = '梵鐘';

  /* ── 側面の輪郭 ── */
  const base = [[0, .434], [.1, .4295], [.2, .4245], [.4, .4150], [.6, .4045], [.8, .3925], [.95, .3805], [1.06, .3690], [1.13, .3580], [1.17, .3480]];
  const Rb = y => { let i = 0; while (i < base.length - 2 && y > base[i + 1][0]) i++; const p = base[max(0, i - 1)], a = base[i], b = base[i + 1], q = base[min(base.length - 1, i + 2)], h = b[0] - a[0], t = (y - a[0]) / h, m0 = (b[1] - p[1]) / (b[0] - p[0] || 1) * h, m1 = (q[1] - a[1]) / (q[0] - a[0]) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b[1] + (t3 - t2) * m1; };
  const L = { kusa: [.205, .325], ike: [.487, .800], chi: [.832, 1.062], ue: [1.084, 1.150], shita: [.094, .186], naka: [.342, .470], tsuki: .406 };
  const ridge = (y, c, w, h) => { const t = (y - c) / w; return abs(t) < 1 ? h * sqrt(1 - t * t) : 0; };
  const R = y => {                                            // 水平の紐を含む外形
    let r = Rb(y);
    r += .019 * (1 - smooth(.050, .062, y)) + .007 * (1 - smooth(.072, .080, y)) + ridge(y, .026, .026, .006);     // 駒の爪
    for (const [c, w, h] of [[.090, .0035, .0028], [.189, .0055, .005], [.1985, .0028, .0025], [1.078, .0055, .005], [1.0685, .0028, .0025], [1.155, .0055, .005], [1.1645, .003, .003]]) r += ridge(y, c, w, h);
    return r;
  };
  const surf = (th, y, o = 0) => { const e = 2e-3, dr = (Rb(y + e) - Rb(y - e)) / (2 * e), l = hypot(1, dr), r = Rb(y) + o / l; return V(sin(th) * r, y - dr * o / l, cos(th) * r); };
  const nrm = (th, y) => { const e = 2e-3, dr = (Rb(y + e) - Rb(y - e)) / (2 * e), l = hypot(1, dr); return V(sin(th) / l, -dr / l, cos(th) / l); };

  const prof = [];
  for (let y = 0; y <= 1.1701;) { prof.push([R(y), y]); const near = [.005, .026, .056, .076, .090, .189, .1985, 1.0685, 1.078, 1.155, 1.1645].some(c => abs(y - c) < .011); y += near ? .0009 : .008; }
  prof[0] = [.446, 0]; prof.splice(1, 0, [.4515, .0012]);
  for (let i = 1; i <= 10; i++) { const a = i / 10 * PI / 2; prof.push([.3465 - .026 * (1 - cos(a)), 1.170 + .030 * sin(a)]); }
  const dome = r => 1.292 - .092 * (r / .32) ** 2.1;          // 笠形
  for (let i = 1; i <= 60; i++) { const r = .3205 * (1 - i / 60); prof.push([max(r, 1e-4), dome(r) + ridge(r, .292, .007, .006) + ridge(r, .276, .004, .003) + ridge(r, .198, .005, .004) + ridge(r, .211, .003, .0022)]); }
  let S = 0; const arc = prof.map((p, i) => i ? (S += hypot(p[0] - prof[i - 1][0], p[1] - prof[i - 1][1])) : 0);
  const Va = y => { let i = 1; while (i < prof.length - 1 && prof[i][1] < y) i++; return lerp(arc[i - 1], arc[i], clamp((y - prof[i - 1][1]) / (prof[i][1] - prof[i - 1][1] || 1))) / S; };

  /* ── 鋳出しの文様（高さ場） ── */
  const W = big ? 4096 : 2048, Hh = W / 2, cv = canvas(W, Hh), g = cv.getContext('2d', { willReadFrequently: true });
  const X = th => th / TAU * W, Y = y => (1 - Va(y)) * Hh, mx = W / (TAU * .41), my = Hh / S;    // px/m
  g.fillStyle = '#000'; g.fillRect(0, 0, W, Hh); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = g.lineJoin = 'round';
  const local = (th, y, f) => { for (const o of [0, W, -W]) { g.save(); g.translate(X(th) + o, Y(y)); g.scale(mx, my); f(); g.restore(); } };
  const spiral = (x, y, r, dir, a0, turns = 1.35) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40, a = a0 + dir * t * turns * TAU, q = r * (1 - t * .88); g[i ? 'lineTo' : 'moveTo'](x + cos(a) * q, y + sin(a) * q); } g.stroke(); };
  const leaf = (x, y, a, l, w) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .45, -w, l, 0); g.quadraticCurveTo(l * .45, w, 0, 0); g.fill(); g.restore(); };
  { // 下帯: 唐草文
    const n = 24, w = TAU * .41 / n, yc = (L.shita[0] + L.shita[1]) / 2;
    for (let k = 0; k < n; k++) local((k + .5) / n * TAU, yc, () => {
      const s = k % 2 ? 1 : -1; g.lineWidth = .0042;
      g.beginPath(); for (let i = 0; i <= 24; i++) { const x = (i / 24 - .5) * w; g[i ? 'lineTo' : 'moveTo'](x, -s * .024 * cos(x / w * PI) + 0); } g.stroke();
      g.lineWidth = .0034; spiral(0, s * .006, .021, s, -s * PI / 2); g.beginPath(); g.arc(0, s * .006, .0042, 0, TAU); g.fill();
      for (const [x, y, a, l] of [[-.030, s * .006, s * 1.9, .022], [.030, s * .006, PI - s * 1.9, .022], [-.018, -s * .021, -s * 2.3, .016], [.018, -s * .021, -s * .85, .016], [.040, s * .022, s * .5, .015], [-.040, s * .022, PI - s * .5, .015]]) leaf(x, y, a, l, .0062);
    });
    // 上帯: 飛雲文
    const m = 16;
    for (let k = 0; k < m; k++) local((k + .5) / m * TAU, (L.ue[0] + L.ue[1]) / 2, () => {
      g.scale(k % 2 ? 1 : -1, 1); g.lineWidth = .0036;
      spiral(-.026, .003, .0155, 1, PI, 1.2); spiral(.000, -.005, .0185, 1, PI, 1.3); spiral(.026, .004, .0135, -1, 0, 1.15);
      g.beginPath(); g.moveTo(-.042, .018); g.bezierCurveTo(-.01, .024, .02, .022, .046, .013); g.bezierCurveTo(.055, .008, .058, .000, .068, -.004); g.stroke();
      g.lineWidth = .0024; g.beginPath(); g.moveTo(.036, .021); g.quadraticCurveTo(.054, .018, .066, .008); g.stroke();
    });
    // 池の間: 銘文（右から左へ縦書き）
    const F = '"Shippori Mincho B1","Hiragino Mincho ProN","Yu Mincho",serif';
    const mei = [['諸行無常', '是生滅法', '生滅滅已', '寂滅為樂'], ['一打鐘聲', '當願衆生', '脱三界苦', '得見菩提'], ['天下和順', '日月清明', '風雨以時', '災厲不起'], ['除夜之鐘', '令和八年歳次丙午', '十二月三十一日', '百八聲']];
    mei.forEach((cols, p) => local(PI / 4 - p * PI / 2 + (p > 0 ? TAU : 0), (L.ike[0] + L.ike[1]) / 2, () => {
      g.textAlign = 'center'; g.textBaseline = 'middle';
      cols.forEach((s, i) => { const big = s.length <= 4, z = big ? .056 : .0315, st = big ? .066 : .0355, x = .150 - i * .100; [...s].forEach((ch, j) => { g.save(); g.translate(x, -(big ? .099 : .124) + j * st); g.scale(z / 100, z / 100); g.font = `800 100px ${F}`; g.fillText(ch, 0, 0); g.lineWidth = 3; g.strokeText(ch, 0, 0); g.restore(); }); });
    }));
    // 草の間: 蓮華唐草の小枝
    for (let k = 0; k < 4; k++) local(PI / 4 + k * PI / 2, (L.kusa[0] + L.kusa[1]) / 2, () => {
      g.lineWidth = .0036;
      for (const s of [-1, 1]) {
        g.beginPath(); g.moveTo(0, .030); g.bezierCurveTo(s * .05, .036, s * .06, -.030, s * .105, -.012); g.bezierCurveTo(s * .14, .004, s * .15, .034, s * .19, .010); g.stroke();
        spiral(s * .066, .016, .017, -s, s > 0 ? PI : 0); spiral(s * .124, -.018, .015, s, PI / 2); spiral(s * .176, -.012, .014, -s, s > 0 ? PI / 2 : PI / 2);
        for (const [x, y, a] of [[.035, .020, -1.0], [.052, -.018, -2.0], [.096, -.014, .9], [.112, .016, 2.0], [.150, .024, .7], [.156, .012, -.9]]) leaf(s * x, y, s > 0 ? a : PI - a, .021, .008);
      }
      for (let i = -2; i <= 2; i++) leaf(0, .026, -PI / 2 + i * .48, .050 - abs(i) * .006, .0115);
    });
  }
  const src = g.getImageData(0, 0, W, Hh).data, N = W * Hh; let h = new Float32Array(N), q = new Float32Array(N);
  for (let i = 0; i < N; i++) h[i] = src[i * 4] / 255;
  const relief = h.slice(), rad = big ? 2 : 1;
  for (let pass = 0; pass < 2; pass++) {                         // 角を丸めるぼかし
    for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { let s = 0; for (let k = -rad; k <= rad; k++) s += h[j * W + ((i + k + W) % W)]; q[j * W + i] = s / (2 * rad + 1); }
    for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { let s = 0; for (let k = -rad; k <= rad; k++) s += q[clamp(j + k, 0, Hh - 1) * W + i]; h[j * W + i] = s / (2 * rad + 1); }
  }
  // 低周波ノイズ表（鋳肌・緑青に共用）
  const nw = 1024, nh = 512, n1 = new Float32Array(nw * nh), n2 = new Float32Array(nw * nh), n3 = new Float32Array(nw * nh);
  for (let j = 0; j < nh; j++) for (let i = 0; i < nw; i++) { const k = j * nw + i; n1[k] = fbm(i / nw * 14, j / nh * 8, 14, 5); n2[k] = fbm(i / nw * 90 + .3, j / nh * 5 + 40, 0, 3); n3[k] = fbm(i / nw * 200, j / nh * 110 + 90, 200, 2); }
  for (let j = 0; j < nh; j++) for (let i = nw - 40; i < nw; i++) { const t = (i - nw + 40) / 40, k = j * nw; n2[k + i] = lerp(n2[k + i], n2[k + (i - nw + 40)] * .5 + n2[k + i] * .5, t); }
  const hn = new Float32Array(N), sc = nw / W;
  for (let j = 0; j < Hh; j++) { const jj = (j * sc | 0) * nw, seam = [.655, .335].reduce((s, v) => s + .09 * exp(-((((1 - j / Hh) - v) * 900) ** 2)), 0); for (let i = 0; i < W; i++) { const k = jj + (i * sc | 0), a = j * W + i; hn[a] = h[a] + (n3[k] - .5) * .10 + (K.noise(i * .31, j * .31) - .5) * .055 + seam; } }
  const nMap = tex(normalCanvas(hn, W, Hh, big ? 2.6 : 1.7), { aniso: 16 });

  const BR = [.112, .104, .076], DK = [.034, .034, .028], VG = [.072, .132, .104];     // 青銅・煤・緑青（リニア）
  const w2 = W / 2, h2 = Hh / 2, cc = canvas(w2, h2), co = canvas(w2, h2), gc = cc.getContext('2d'), go = co.getContext('2d'), ic = gc.createImageData(w2, h2), io = go.createImageData(w2, h2);
  const bil = (f, x, y) => { const xi = x | 0, yi = min(nh - 2, y | 0), u = x - xi, v = y - yi, a = yi * nw, i1 = (xi + 1) % nw; return lerp(lerp(f[a + xi], f[a + i1], u), lerp(f[a + nw + xi], f[a + nw + i1], u), v); };
  const enc = v => 255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055);
  const Yv = Float32Array.from({ length: h2 }, (_, j) => { const v = (1 - j / h2) * S; let i = 1; while (i < arc.length - 1 && arc[i] < v) i++; return prof[i][1]; });
  for (let j = 0; j < h2; j++) for (let i = 0; i < w2; i++) {
    const kx = i * 2 * sc, ky = j * 2 * sc, N1 = bil(n1, kx, ky), N2 = bil(n2, kx, ky), N3 = bil(n3, kx, ky), a = j * 2 * W + i * 2, y = Yv[j], b = j * w2 + i << 2;
    const edge = clamp((h[a] - relief[a] * .15) * 1.2), rec = clamp(relief[max(0, a - 6 * W)] - h[a] + .0);         // 凹部の溜まり
    let vg = smooth(.54, .76, N1 * .62 + N2 * .40) * .8 + smooth(1.10, 1.24, y) * .35 + smooth(.12, .02, y) * .25;
    vg = clamp(vg + rec * .4 - h[a] * .55);
    const th = i / w2 * TAU; let wear = 0; for (const c of [PI / 2, 3 * PI / 2]) wear += exp(-(((th - c) * .41) ** 2 + (y - L.tsuki) ** 2) / .018);
    vg *= 1 - clamp(wear); const soot = smooth(.45, .75, N1 * .5 + N3 * .5) * .55;
    const hi = 1 + h[a] * .55 + wear * .35;
    for (let c = 0; c < 3; c++) ic.data[b + c] = enc(clamp(lerp(lerp(BR[c], DK[c], soot) * hi, VG[c], vg * .8)));
    ic.data[b + 3] = io.data[b + 3] = 255; io.data[b] = 255; io.data[b + 1] = 255 * clamp(.44 + vg * .38 + soot * .16 - h[a] * .08 - wear * .08 + (N3 - .5) * .2); io.data[b + 2] = 255 * clamp(.92 - vg * .62);
  }
  gc.putImageData(ic, 0, 0); go.putImageData(io, 0, 0);
  const mrMap = tex(co), body = new T.MeshStandardMaterial({ name: '青銅・側面', map: tex(cc, { srgb: true }), normalMap: nMap, roughnessMap: mrMap, metalnessMap: mrMap, roughness: 1, metalness: 1 });
  const cast = new T.MeshStandardMaterial({ name: '青銅・鋳物', color: 0xffffff, vertexColors: true, roughness: .50, metalness: .78 });
  const inner = new T.MeshStandardMaterial({ name: '青銅・内面', vertexColors: true, roughness: .66, metalness: .45, side: T.DoubleSide });
  const patina = (ao, x, y, z) => { const n = fbm(x * 22 + z * 13 + 50, y * 22 + z * 9 + 50, 0, 3), v = clamp(smooth(.50, .76, n) * .55 + (1 - ao) * .5), a = lerp(.28, 1.15, ao ** 1.4); return [0, 1, 2].map(c => lerp(BR[c], VG[c], v) * a); };

  /* ── 側面メッシュ ── */
  const nT = big ? 384 : 224, A = new Acc();
  for (let j = 0; j < prof.length; j++) { const p = prof[max(0, j - 1)], n = prof[min(prof.length - 1, j + 1)], dx = n[0] - p[0], dy = n[1] - p[1], l = hypot(dx, dy); for (let i = 0; i <= nT; i++) { const th = i / nT * TAU; A.v(V(sin(th) * prof[j][0], prof[j][1], cos(th) * prof[j][0]), V(sin(th) * dy / l, -dx / l, cos(th) * dy / l), i / nT, arc[j] / S, 1); } }
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < nT; i++) { const a = j * (nT + 1) + i, b = a + nT + 1; A.i.push(a, a + 1, b, a + 1, b + 1, b); }
  const side = A.build(body); side.name = '鐘身'; G.add(side);
  const ip = [[.4465, .0004], [.438, -.002], [.366, .000], [.360, .006], [.354, .1], [.350, .4], [.342, .7], [.325, 1.0], [.300, 1.12], [.22, 1.19], [.10, 1.215], [1e-3, 1.22]], ia = new Acc(), im = ip.length - 1;
  ia.grid(nT, 110, (a, b) => { const q = clamp(b) * im, k = min(im - 1, q | 0), t = q - k, th = a * TAU, y = lerp(ip[k][1], ip[k + 1][1], t), r = lerp(ip[k][0], ip[k + 1][0], t) - (k > 3 ? .0016 * smooth(.86, 1, abs(sin(y * 21))) : 0), n = fbm(a * 40, y * 16 + 3, 40, 4), n2 = fbm(a * 120, y * 2.2 + 9, 120, 2); return { p: V(sin(th) * (r + (n - .5) * .004), y, cos(th) * (r + (n - .5) * .004)), c: [0, 1, 2].map(c => lerp(BR[c], VG[c], smooth(.40, .75, n * .75 + n2 * .25) * .45) * lerp(1.0, .55, y)) }; });
  const inn = ia.build(inner);
  inn.name = '内面'; inn.receiveShadow = true; G.add(inn);

  /* ── 袈裟襷の紐・区画・乳・撞座 ── */
  const D = new Acc(), hw = .176, half = (r, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const a = PI * i / n; return [r * cos(a), r * .85 * sin(a) - .0006]; });
  const cord = (pts, r) => { const fr = pts.map((p, i) => { const a = surf(...p), b = surf(...pts[min(i + 1, pts.length - 1)]).sub(surf(...pts[max(i - 1, 0)])).normalize(), n = nrm(...p), x = V().crossVectors(n, b).normalize(); return { p: a, x, y: n }; }); const c = patina(.8, fr[0].p.x, fr[0].p.y, fr[0].p.z); D.sweep(half(r), fr, { smooth: true, closed: false, c }); };
  const seg = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]);
  const frame = (t0, t1, y0, y1, r) => { const m = .010 / .41, k = .010, c = (tx, ty, a0) => Array.from({ length: 5 }, (_, i) => { const a = a0 + i / 5 * PI / 2; return [tx + cos(a) * m, ty + sin(a) * k]; }); const P = [...seg([t0 + m, y0], [t1 - m, y0], 36), ...c(t1 - m, y0 + k, -PI / 2), ...seg([t1, y0 + k], [t1, y1 - k], 20), ...c(t1 - m, y1 - k, 0), ...seg([t1 - m, y1], [t0 + m, y1], 36), ...c(t0 + m, y1 - k, PI / 2), ...seg([t0, y1 - k], [t0, y0 + k], 20), ...c(t0 + m, y0 + k, PI)]; P.push(P[0], P[1]); cord(P, r); };
  const chiProf = [[.0205, 0], [.0205, .0030], [.0180, .0050], [.0150, .0054], [.0110, .0062], [.0092, .0095], [.0100, .0130], [.0128, .0170], [.0142, .0215], [.0134, .0262], [.0100, .0305], [.0055, .0335], [.0022, .0362], [1e-4, .0378]];
  const chiG = new T.LatheGeometry(chiProf.map(p => new T.Vector2(...p)), 20); let nChi = 0;
  const chi = (th, y, s = 1) => { const n = nrm(th, y), M = new T.Matrix4().makeBasis(V(cos(th), 0, -sin(th)), n, V().crossVectors(V(cos(th), 0, -sin(th)), n)); M.scale(V(s, s, s)).setPosition(surf(th, y, -.001)); D.geo(chiG, M, patina(.97, sin(th) * .4, y * .4, cos(th) * .4)); nChi++; };
  for (let k = 0; k < 4; k++) {
    const c = k * PI / 2, t0 = c + hw + .022, t1 = c + PI / 2 - hw - .022, isT = k % 2 === 1;
    for (const [a, b] of [L.kusa, L.ike, L.chi]) { frame(t0, t1, a, b, .0050); frame(t0 + .026, t1 - .026, a + .0105, b - .0105, .0026); }
    for (const s of [-1, 1]) {                                                      // 縦帯の紐
      const gap = isT ? [L.tsuki - .098, L.tsuki + .098] : null, inT = .052;
      cord(seg([c + s * hw, .199], [c + s * hw, 1.066], 60), .0044);
      for (const o of [inT, inT + .016]) gap ? [[.199, gap[0]], [gap[1], 1.066]].forEach(([a, b]) => cord(seg([c + s * o, a], [c + s * o, b], 40), .0026)) : cord(seg([c + s * o, .199], [c + s * o, 1.066], 60), .0026);
    }
    for (const y of [L.naka[0] + .044, L.naka[1] - .044, (L.naka[0] + L.naka[1]) / 2]) cord(seg([c + hw + .012, y], [c + PI / 2 - hw - .012, y], 40), y === (L.naka[0] + L.naka[1]) / 2 ? .0046 : .0026);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) chi(lerp(t0 + .092, t1 - .092, i / 4), lerp(L.chi[0] + .034, L.chi[1] - .034, j / 4));
    chi(c, .905, 1.06); chi(c, .989, 1.06);                                         // 縦帯の乳 2×4 → 計108
  }
  G.userData.chi = nChi;
  const lotus = (r, a) => {                                                          // 八葉複弁蓮華文
    const R0 = .0290, R1 = .0735; let z = 0;
    if (r < R0) { z = .0125 - .0015 * (r / R0) ** 4 * 3; if (r > R0 - .002) z -= .004 * ((r - R0 + .002) / .002); const s = (u, v, q) => { const d = hypot(r * cos(a) - u, r * sin(a) - v) / q; return d < 1 ? .0034 * sqrt(1 - d * d) : 0; }; z += s(0, 0, .0052); for (let i = 0; i < 8; i++) z += s(.0175 * cos(i * PI / 4), .0175 * sin(i * PI / 4), .0042); return z; }
    if (r < R0 + .006) return .0045 + .0016 * abs(cos(a * 32));
    if (r < R1) {
      const w = PI / 4, t = (r - R0 - .006) / (R1 - R0 - .006), pet = (off, lift) => { const x = a + off, d = (x - Math.round(x / w) * w) / (w / 2), ww = .98 * sqrt(max(0, 1 - (max(0, t - .42) / .58) ** 2.4)); const e = abs(d) / (ww || 1e-6); if (e >= 1) return 0; const lobe = sqrt(max(0, 1 - ((e - .46) / .54) ** 2)); return lift + .0055 * lobe * sin(PI * clamp(t * .8 + .15)) ** .6 + .0028 * smooth(.70, .97, t) + .0016 * smooth(.80, .93, e); };
      return max(.0028, pet(0, .0052), pet(w / 2, .0030) * .92);
    }
    if (r < .0770) return .0085 * sqrt(max(0, 1 - ((r - .07525) / .00175) ** 2)) + .003;
    if (r < .0880) { const n = 40, d = hypot((a / TAU * n - Math.round(a / TAU * n)) * TAU / n * r, r - .0825) / .0048; return .003 + (d < 1 ? .0046 * sqrt(1 - d * d) : 0); }
    return max(0, .0085 * sqrt(max(0, 1 - ((r - .0898) / .0018) ** 2)));
  };
  for (const c of [PI / 2, 3 * PI / 2]) {
    const Rr = .0917, f = (a, b) => { const r = Rr * max(b, 1e-4), an = a * TAU, u = r * cos(an), v = r * sin(an); const z = b >= .999 ? -.002 : lotus(r, an); return { p: surf(c + u / .415, L.tsuki + v, z), c: patina(clamp(.40 + z * 62), c + u * 4, v * 4 + 7, z), u: a, v: b }; };
    D.grid(big ? 256 : 160, big ? 92 : 60, f, 1, true);
  }
  const det = D.build(cast); det.name = '袈裟襷・乳・撞座'; G.add(det);

  const ry = new T.Mesh(sculpt(big ? window.SCULPT.ryuzu : window.SCULPT.ryuzuS, patina), cast); ry.name = '竜頭'; ry.position.y = 1.262; ry.castShadow = ry.receiveShadow = true; G.add(ry);
  G.userData.surf = surf; G.userData.nrm = nrm; G.userData.L = L;
  return G;
};
