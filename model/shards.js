// 鐘を、厚みのあるかけらに切り分け、剛体として落とす。
//   切り分け  鐘の壁の「中ほどの面」に種を置いてボロノイ分割し、外側・内側・紐や乳のメッシュを境目で実際に切る。割れ口（壁の厚みの面）も張る
//   かけら    隣り合う区画をまとめて一つの剛体にする。大きさは fate.js の brk.size（撞座からの距離ごと）が決める
//   運動      重力、床・撞木・かけら同士の衝突、摩擦、はね返り。床に当たった強さが素材の強さを超えると、もう一度割れる
window.buildShards = (K, bell, BY) => {
  const { T, rnd } = K, { PI, sin, cos, min, max, abs, hypot, sqrt, exp } = Math, G = new T.Group(); G.name = 'かけら'; G.visible = false;
  const by = n => bell.children.find(o => o.name === n), body = by('鐘身'), inn = by('内面'), det = by('袈裟襷・乳・撞座');

  /* ── 壁の中ほどの面（r, y）と、内側の面 ── */
  const MID = [[.405, 0], [.400, .2], [.386, .4], [.377, .6], [.366, .8], [.353, 1.0], [.334, 1.12], [.292, 1.205], [.21, 1.24], [.10, 1.254], [0, 1.257]], INN = [[.366, 0], [.354, .1], [.350, .4], [.342, .7], [.325, 1.0], [.300, 1.12], [.22, 1.19], [.10, 1.215], [0, 1.22]];
  const sl = [0]; for (let i = 1; i < MID.length; i++) sl.push(sl[i - 1] + hypot(MID[i][0] - MID[i - 1][0], MID[i][1] - MID[i - 1][1])); const SL = sl[sl.length - 1];
  const pr = [0, 0, 0], proj = (r, y) => { let bd = 9; for (let i = 0; i < MID.length - 1; i++) { const a = MID[i], b = MID[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], t = min(1, max(0, ((r - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))), px = a[0] + dx * t, py = a[1] + dy * t, d = (px - r) ** 2 + (py - y) ** 2; if (d < bd) { bd = d; pr[0] = px; pr[1] = py; pr[2] = sl[i] + (sl[i + 1] - sl[i]) * t; } } return pr; };
  const midAt = s => { let i = 0; while (i < MID.length - 2 && sl[i + 1] < s) i++; const t = (s - sl[i]) / (sl[i + 1] - sl[i]); return [MID[i][0] + (MID[i + 1][0] - MID[i][0]) * t, MID[i][1] + (MID[i + 1][1] - MID[i][1]) * t]; };
  const NI = 256, inR = new Float32Array(NI + 1), inY = new Float32Array(NI + 1); { let k = 0; const P = []; for (let i = 0; i < INN.length - 1; i++) for (let j = 0; j < 40; j++) { const t = j / 40, r = INN[i][0] + (INN[i + 1][0] - INN[i][0]) * t, y = INN[i][1] + (INN[i + 1][1] - INN[i][1]) * t; P.push([proj(r, y)[2], r, y]); } P.push([SL, 0, 1.22]); for (let i = 0; i <= NI; i++) { const s = i / NI * SL; while (k < P.length - 2 && P[k + 1][0] < s) k++; const a = P[k], b = P[k + 1], t = min(1, max(0, (s - a[0]) / (b[0] - a[0] || 1))); inR[i] = a[1] + (b[1] - a[1]) * t; inY[i] = a[2] + (b[2] - a[2]) * t; } }

  /* ── 種。撞座のまわりは放射状と同心円のひび、離れるほど粗く ── */
  const HX = .386, HY = .406, S = [], far = (x, y, z, q) => S.every(p => (p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2 > q * q), put = (th, y) => { const [r, yy] = proj(.386, y); S.push([sin(th) * r, yy, cos(th) * r]); };
  put(PI / 2, HY); for (const [q, n, o] of [[.042, 5, 0], [.088, 8, .3], [.145, 11, .1], [.215, 14, .4], [.30, 16, .2]]) for (let i = 0; i < n; i++) { const a = (i + o + (rnd() - .5) * .34) / n * 2 * PI, k = q * (1 + (rnd() - .5) * .16), y = HY + sin(a) * k; if (y > .012) put(PI / 2 + cos(a) * k / HX, y); }
  for (let i = 0; i < 24000; i++) { const s = rnd() * SL, [r, y] = midAt(s); if (rnd() > r / .405) continue; const th = rnd() * 2 * PI, x = sin(th) * r, z = cos(th) * r, d = hypot(x - HX, y - HY, z); if (d < .33) continue; if (far(x, y, z, .064 + .022 * min(1, (d - .33) / .5))) S.push([x, y, z]); }
  const N = S.length, GC = .135, gk = (a, b, c) => a * 961 + b * 31 + c, grid = new Map(); S.forEach((p, i) => { const k = gk(...p.map(v => Math.floor(v / GC) + 8)); (grid.get(k) || grid.set(k, []).get(k)).push(i); });
  const near = (x, y, z) => { const a = Math.floor(x / GC) + 8, b = Math.floor(y / GC) + 8, c = Math.floor(z / GC) + 8; let bd = 9, bi = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const l = grid.get(gk(a + i, b + j, c + k)); if (l) for (const q of l) { const p = S[q], d = (p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2; if (d < bd) { bd = d; bi = q; } } } return bi; };

  /* ── メッシュを境目で切る ── */
  const area = new Float32Array(N), cen = new Float32Array(N * 3), rim = Array.from({ length: N }, () => []), cap = { p: [], n: [], c: [] }, parts = [];
  for (const m of [body, det, inn]) {
    const g = m.geometry, P = g.attributes.position.array, A = ['position', 'normal', 'uv', 'color'].filter(k => g.attributes[k]).map(k => [k, g.attributes[k].array, g.attributes[k].itemSize]), ix = g.index.array, nv = P.length / 3, id = new Float32Array(nv), M = new Float32Array(nv * 3), keep = new Uint32Array(ix.length), out = A.map(() => []), oc = []; let nk = 0;
    for (let i = 0; i < nv; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], r = hypot(x, z) || 1e-6; proj(r, y); let a = x / r * pr[0], b = pr[1], c = z / r * pr[0];
      const wa = a + .0075 * sin(b * 31 + c * 17) + .0032 * sin(b * 97 - c * 71 + 2), wb = b + .0075 * sin(a * 29 - c * 23 + 1) + .0032 * sin(a * 89 + c * 101), wc = c + .0075 * sin(a * 19 + b * 27 + 3) + .0032 * sin(a * 107 - b * 83); M[i * 3] = wa; M[i * 3 + 1] = wb; M[i * 3 + 2] = wc; id[i] = near(wa, wb, wc); }   // 境目を少し波打たせる
    const f = (k, v) => { const p = S[k]; return (M[v * 3] - p[0]) ** 2 + (M[v * 3 + 1] - p[1]) ** 2 + (M[v * 3 + 2] - p[2]) ** 2; };
    for (let t = 0; t < ix.length; t += 3) {
      const tri = [ix[t], ix[t + 1], ix[t + 2]], c0 = id[tri[0]], c1 = id[tri[1]], c2 = id[tri[2]];
      if (m === body) { const [a, b, c] = tri.map(v => v * 3), ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], s = hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; area[c0] += s; for (let k = 0; k < 3; k++) cen[c0 * 3 + k] += s * M[tri[0] * 3 + k]; }
      if (c0 === c1 && c1 === c2) { keep[nk++] = tri[0]; keep[nk++] = tri[1]; keep[nk++] = tri[2]; continue; }
      const cs = [...new Set([c0, c1, c2])];
      for (const c of cs) {
        let poly = [[1, 0, 0, -1], [0, 1, 0, -1], [0, 0, 1, -1]];                 // 重心座標と、次の辺がどの区画との境目か
        for (const o of cs) if (o !== c) { const g3 = tri.map(v => f(c, v) - f(o, v)), val = q => q[0] * g3[0] + q[1] * g3[1] + q[2] * g3[2], res = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], va = val(a), vb = val(b); if (va <= 0) res.push(vb <= 0 ? a : [a[0], a[1], a[2], a[3]]); if (va <= 0 !== vb <= 0) { const k = va / (va - vb); res.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, va <= 0 ? o : a[3]]); } } poly = res; if (poly.length < 3) break; }
        if (poly.length < 3) continue;
        for (let i = 1; i < poly.length - 1; i++) for (const q of [poly[0], poly[i], poly[i + 1]]) { A.forEach(([, a, n], j) => { for (let k = 0; k < n; k++) out[j].push(q[0] * a[tri[0] * n + k] + q[1] * a[tri[1] * n + k] + q[2] * a[tri[2] * n + k]); }); oc.push(c); }
        if (m === body) poly.forEach((q, i) => {                                  // 割れ口: 外側の切り口から、内側の面まで
          if (q[3] < 0) return; const e = poly[(i + 1) % poly.length], W = [q, e].map(w => { const x = w[0] * P[tri[0] * 3] + w[1] * P[tri[1] * 3] + w[2] * P[tri[2] * 3], y = w[0] * P[tri[0] * 3 + 1] + w[1] * P[tri[1] * 3 + 1] + w[2] * P[tri[2] * 3 + 1], z = w[0] * P[tri[0] * 3 + 2] + w[1] * P[tri[1] * 3 + 2] + w[2] * P[tri[2] * 3 + 2], r = hypot(x, z) || 1e-6, s = proj(r, y)[2] / SL * NI, k = min(NI - 1, s | 0), u = s - k, ri = inR[k] + (inR[k + 1] - inR[k]) * u; return [[x, y, z], [x / r * ri, inY[k] + (inY[k + 1] - inY[k]) * u, z / r * ri]]; });
          const [[a, a2], [b, b2]] = W, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = a2[0] - a[0], vy = a2[1] - a[1], vz = a2[2] - a[2]; let n = [vy * uz - vz * uy, vz * ux - vx * uz, vx * uy - vy * ux]; const l = hypot(...n); if (l < 1e-9) return; n = n.map(v => v / l);
          for (const p of [a, a2, b, b, a2, b2]) { cap.p.push(...p); cap.n.push(...n); cap.c.push(c); } rim[c].push(a, a2);
        });
      }
    }
    const mk = (attrs, idx) => { const q = new T.BufferGeometry(); for (const [k, a] of attrs) q.setAttribute(k, a); if (idx) q.setIndex(new T.BufferAttribute(idx, 1)); q.boundingSphere = new T.Sphere(new T.Vector3(0, .6, 0), 30); return q; };
    const g1 = mk([...A.map(([k]) => [k, g.attributes[k]]), ['cid', new T.BufferAttribute(id, 1)]], keep.slice(0, nk)), g2 = mk([...A.map(([k, , n], j) => [k, new T.BufferAttribute(new Float32Array(out[j]), n)]), ['cid', new T.BufferAttribute(new Float32Array(oc), 1)]]); parts.push([m, g1], [m, g2]);
  }
  const cg = new T.BufferGeometry(); for (const [k, a, n] of [['position', cap.p, 3], ['normal', cap.n, 3], ['cid', cap.c, 1]]) cg.setAttribute(k, new T.BufferAttribute(new Float32Array(a), n)); cg.boundingSphere = new T.Sphere(new T.Vector3(0, .6, 0), 30); parts.push([null, cg]);

  /* ── 区画ごとの重さ、重心、床に触れる角 ── */
  const TW = .064, cells = S.map((p, i) => {
    const a = area[i], c = a ? [cen[i * 3] / a, cen[i * 3 + 1] / a, cen[i * 3 + 2] / a] : p, r = hypot(c[0], c[2]) || 1e-6, n = [c[0] / r, 0, c[2] / r], top = c[1] > 1.19, u = top ? [1, 0, 0] : [-n[2], 0, n[0]], v = top ? [0, 0, 1] : [0, 1, 0], pts = [], R = rim[i];
    for (let k = 0; k < 6; k++) { const e = k / 6 * 2 * PI + i, d = [0, 1, 2].map(j => cos(e) * u[j] + sin(e) * v[j]); for (const o of [0, 1]) { let b = -9, w = null; for (let j = o; j < R.length; j += 2) { const q = R[j], s = q[0] * d[0] + q[1] * d[1] + q[2] * d[2]; if (s > b) { b = s; w = q; } } if (w) pts.push(w); } }
    let nn = 9; S.forEach((q, j) => { if (j !== i) nn = min(nn, hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])); });
    return { c, m: max(a, 1e-4) * TW, pts, rad: min(.033, nn * .47), d: hypot(c[0] - HX, c[1] - HY, c[2]), top: hypot(c[0], c[2]) < .20 && c[1] > 1.15 };
  });

  /* ── 剛体 ── */
  const FX = new Float32Array(N * 8), tex = new T.DataTexture(FX, N, 2, T.RGBAFormat, T.FloatType); tex.magFilter = tex.minFilter = T.NearestFilter;
  let B = [], hist = [], head = 0, time = 0, spec = null, live = false, asleep = 0, pairs = [], onHit = null, qbi = [0, 0, 0, 1], recT = 0;
  const ident = () => { for (let i = 0; i < N; i++) { FX[i * 4] = FX[i * 4 + 1] = FX[i * 4 + 2] = 0; FX[i * 4 + 3] = 1; for (let k = 0; k < 4; k++) FX[(N + i) * 4 + k] = 0; } tex.needsUpdate = true; };
  const mulq = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const rot = (q, x, y, z, o) => { const [a, b, c, w] = q, tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); o[0] = x + w * tx + b * tz - c * ty; o[1] = y + w * ty + c * tx - a * tz; o[2] = z + w * tz + a * ty - b * tx; return o; };
  const inv3 = m => { const [a, b, c, d, e, f] = m, A = d * f - e * e, B1 = c * e - b * f, C = b * e - c * d, D = a * A + b * B1 + c * C; return [A / D, B1 / D, C / D, (a * f - c * c) / D, (b * c - a * e) / D, (a * d - b * b) / D]; };   // 対称行列 xx xy xz yy yz zz
  const make = (ids, from) => {                                // 区画の集まりから剛体を作る。from があれば、割れる前の剛体の動きを引き継ぐ
    let m = 0; const c = [0, 0, 0]; for (const i of ids) { const q = cells[i]; m += q.m; for (let k = 0; k < 3; k++) c[k] += q.m * q.c[k]; } for (let k = 0; k < 3; k++) c[k] /= m;
    const I = [0, 0, 0, 0, 0, 0], pts = [], sph = []; for (const i of ids) { const q = cells[i], x = q.c[0] - c[0], y = q.c[1] - c[1], z = q.c[2] - c[2], s = q.m * (q.m / TW + TW * TW) / 9; I[0] += q.m * (y * y + z * z) + s; I[3] += q.m * (x * x + z * z) + s; I[5] += q.m * (x * x + y * y) + s; I[1] -= q.m * x * y; I[2] -= q.m * x * z; I[4] -= q.m * y * z; for (const p of q.pts) pts.push(p[0] - c[0], p[1] - c[1], p[2] - c[2]); sph.push([x, y, z, q.rad]); }
    const b = { ids, m, c, Ii: inv3(I), pts: new Float32Array(pts), sph, x: [0, 0, 0], q: [0, 0, 0, 1], v: [0, 0, 0], w: [0, 0, 0], rest: 0, sleep: false, cut: 0 };
    if (from) { const r = rot(from.q, c[0] - from.c[0], c[1] - from.c[1], c[2] - from.c[2], [0, 0, 0]), [a, e, f] = from.w; b.x = [from.x[0] + r[0], from.x[1] + r[1], from.x[2] + r[2]]; b.q = [...from.q]; b.v = [from.v[0] + e * r[2] - f * r[1], from.v[1] + f * r[0] - a * r[2], from.v[2] + a * r[1] - e * r[0]]; b.w = [...from.w]; }
    return b; };
  const group = (ids, size) => {                               // 目標の大きさになるよう、近い区画どうしをまとめる
    const o = ids.map(i => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(a => a[1]), C = []; for (const i of o) { const c = cells[i].c, s = size(cells[i].d); if (C.every(j => hypot(cells[j].c[0] - c[0], cells[j].c[1] - c[1], cells[j].c[2] - c[2]) > s * .9)) C.push(i); }
    const L = C.map(() => []); for (const i of ids) { const c = cells[i].c; let b = 9, w = 0; C.forEach((j, k) => { const q = cells[j].c, d = hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) * (.8 + .4 * ((j * 7919 + i * 104729) % 97) / 97); if (d < b) { b = d; w = k; } }); L[w].push(i); } return L.filter(l => l.length); };
  const o1 = [0, 0, 0], o2 = [0, 0, 0], ang = (b, x, y, z, o) => { const q = b.q; rot([-q[0], -q[1], -q[2], q[3]], x, y, z, o1); const I = b.Ii; return rot(q, I[0] * o1[0] + I[1] * o1[1] + I[2] * o1[2], I[1] * o1[0] + I[3] * o1[1] + I[4] * o1[2], I[2] * o1[0] + I[4] * o1[1] + I[5] * o1[2], o); };
  const push = (b, rx, ry, rz, jx, jy, jz) => { const k = 1 / b.m; b.v[0] += jx * k; b.v[1] += jy * k; b.v[2] += jz * k; ang(b, ry * jz - rz * jy, rz * jx - rx * jz, rx * jy - ry * jx, o2); b.w[0] += o2[0]; b.w[1] += o2[1]; b.w[2] += o2[2]; };
  const eff = (b, rx, ry, rz, nx, ny, nz) => { ang(b, ry * nz - rz * ny, rz * nx - rx * nz, rx * ny - ry * nx, o2); return 1 / b.m + (o2[1] * rz - o2[2] * ry) * nx + (o2[2] * rx - o2[0] * rz) * ny + (o2[0] * ry - o2[1] * rx) * nz; };
  const hit = (a, ra, b, rb, nx, ny, nz, e, mu, share = 1) => {      // a を法線の向きへ押す。b が null なら動かない相手。戻り値は当たった速さ
    let vx = a.v[0] + a.w[1] * ra[2] - a.w[2] * ra[1], vy = a.v[1] + a.w[2] * ra[0] - a.w[0] * ra[2], vz = a.v[2] + a.w[0] * ra[1] - a.w[1] * ra[0];
    if (b) { if (rb) { vx -= b.v[0] + b.w[1] * rb[2] - b.w[2] * rb[1]; vy -= b.v[1] + b.w[2] * rb[0] - b.w[0] * rb[2]; vz -= b.v[2] + b.w[0] * rb[1] - b.w[1] * rb[0]; } else { vx -= b[0]; vy -= b[1]; vz -= b[2]; } }
    const vn = vx * nx + vy * ny + vz * nz; if (vn >= 0) return 0; const B2 = b && rb ? b : null, kn = eff(a, ...ra, nx, ny, nz) + (B2 ? eff(b, ...rb, nx, ny, nz) : 0), j = -(1 + (vn < -.35 ? e : 0)) * vn / kn * share;
    let tx = vx - vn * nx, ty = vy - vn * ny, tz = vz - vn * nz; const tl = hypot(tx, ty, tz); let jx = nx * j, jy = ny * j, jz = nz * j; if (tl > 1e-5) { tx /= tl; ty /= tl; tz /= tl; const jt = min(mu * j, tl / (eff(a, ...ra, tx, ty, tz) + (B2 ? eff(b, ...rb, tx, ty, tz) : 0)) * share); jx -= tx * jt; jy -= ty * jt; jz -= tz * jt; }
    push(a, ...ra, jx, jy, jz); if (B2) push(b, ...rb, -jx, -jy, -jz); return -vn; };
  const floorAt = (x, z) => max(abs(x), abs(z)) < 2.42 ? .004 : -.90, r3 = [0, 0, 0], q3 = [0, 0, 0], tmp = [0, 0, 0];
  const wake = b => { if (b.sleep) { b.sleep = false; b.rest = 0; } };
  const broad = dt => {                                        // 近くにあるかけらの組
    const L = []; B.forEach((b, i) => { if (b.fixed) return; b.sw = b.sph.map(s => { rot(b.q, s[0], s[1], s[2], tmp); return [tmp[0], tmp[1], tmp[2], s[3]]; }); b.sw.forEach((s, k) => L.push([b, k, b.x[0] + s[0], b.x[1] + s[1], b.x[2] + s[2]])); }); const H = new Map(), C = .1, key = (a, b, c) => (a + 200) * 160000 + (b + 200) * 400 + c + 200; pairs = [];
    for (const l of L) { const a = Math.floor(l[2] / C), b = Math.floor(l[3] / C), c = Math.floor(l[4] / C); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const h = H.get(key(a + i, b + j, c + k)); if (h) for (const o of h) if (o[0] !== l[0] && !(o[0].sleep && l[0].sleep)) { const d = hypot(o[2] - l[2], o[3] - l[3], o[4] - l[4]), R = o[0].sph[o[1]][3] + l[0].sph[l[1]][3]; if (d < R + .02 + hypot(o[0].v[0] - l[0].v[0], o[0].v[1] - l[0].v[1], o[0].v[2] - l[0].v[2]) * dt) pairs.push([o[0], o[1], l[0], l[1], R]); } } const q = key(a, b, c); (H.get(q) || H.set(q, []).get(q)).push(l); } };
  const crack = [];                                            // 床に当たって、もう一度割れるもの
  const sub = (h, log) => {
    for (const b of B) { if (b.sleep || b.fixed) continue; b.v[1] -= 9.81 * h; const k = 1 - .25 * h; for (let i = 0; i < 3; i++) { b.v[i] *= k; b.w[i] *= 1 - .6 * h; b.x[i] += b.v[i] * h; } const [a, c, d] = b.w, q = b.q, dq = mulq([a, c, d, 0], q); let l = 0; for (let i = 0; i < 4; i++) { q[i] += dq[i] * h * .5; l += q[i] * q[i]; } l = 1 / sqrt(l); for (let i = 0; i < 4; i++) q[i] *= l;
      const low = b.x[1] - .9; if (low > .1) continue; const P = b.pts; let deep = 0, n = 0, vmax = 0; const F = floorAt(b.x[0], b.x[2]), id = []; for (let i = 0; i < P.length; i += 3) { rot(q, P[i], P[i + 1], P[i + 2], r3); const y = b.x[1] + r3[1] - F; if (y < 0) { id.push([y, [r3[0], r3[1], r3[2]]]); deep = min(deep, y); } }
      n = id.length; if (!n) continue; if (n > 6) { id.sort((a, c) => a[0] - c[0]); id.length = 6; n = 6; } for (const [, r] of id) vmax = max(vmax, hit(b, r, null, null, 0, 1, 0, spec.e, .55, n > 2 ? .55 : .9)); if (deep < -.0015) b.x[1] -= (deep + .0015) * .45; b.ground = true;
      if (vmax > .9) { onHit?.(b.m * spec.rho, vmax); if (b.ids.length > 1 && vmax > spec.vBreak && b.cut < 5) crack.push([b, vmax]); } }
    for (const [a, i, b, j, R] of pairs) { if (a.dead || b.dead) continue; const s = a.sw[i], t = b.sw[j], dx = a.x[0] + s[0] - b.x[0] - t[0], dy = a.x[1] + s[1] - b.x[1] - t[1], dz = a.x[2] + s[2] - b.x[2] - t[2], d = hypot(dx, dy, dz); if (d >= R || d < 1e-5) continue; const nx = dx / d, ny = dy / d, nz = dz / d; q3[0] = t[0]; q3[1] = t[1]; q3[2] = t[2]; const v = hit(a, [s[0], s[1], s[2]], b, [t[0], t[1], t[2]], nx, ny, nz, .1, .5, .7); if (v > .25) { wake(a); wake(b); } const pen = (R - d) * .3, ka = a.sleep ? 0 : 1 / a.m, kb = b.sleep ? 0 : 1 / b.m, k = pen / (ka + kb || 1); a.x[0] += nx * k * ka; a.x[1] += ny * k * ka; a.x[2] += nz * k * ka; b.x[0] -= nx * k * kb; b.x[1] -= ny * k * kb; b.x[2] -= nz * k * kb; }
    for (const b of B) if (!b.sleep && !b.fixed && b.x[0] + .5 > log.x) for (const s of b.sw || []) { const x = b.x[0] + s[0], y = b.x[1] + s[1] - 1.125, z = b.x[2] + s[2], r = hypot(y, z); if (x + s[3] < log.x || r > .098 + s[3]) continue; const f = x + s[3] - log.x, g = .098 + s[3] - r; if (f < g && f < .09) { b.x[0] -= f * .5; hit(b, [s[0], s[1], s[2]], [log.v, 0, 0], null, -1, 0, 0, .1, .4, .8); } else { const l = r || 1; b.x[1] += y / l * g * .5; b.x[2] += z / l * g * .5; hit(b, [s[0], s[1], s[2]], [log.v, 0, 0], null, 0, y / l, z / l, .1, .4, .8); } }   // 撞木に当たる
  };
  const bq = new T.Quaternion(), bp = new T.Vector3(), bs = new T.Vector3();
  const write = () => {                                        // 剛体の動きを、鐘に固定した座標でテクスチャへ
    bell.matrixWorld.decompose(bp, bq, bs); qbi = [-bq.x, -bq.y, -bq.z, bq.w];
    for (const b of B) { if (b.fixed) continue; const q = mulq(qbi, b.q), p = rot(qbi, b.x[0] - bp.x, b.x[1] - bp.y, b.x[2] - bp.z, [0, 0, 0]), c = rot(q, ...b.c, [0, 0, 0]); for (const i of b.ids) { for (let k = 0; k < 4; k++) FX[i * 4 + k] = q[k]; for (let k = 0; k < 3; k++) FX[(N + i) * 4 + k] = p[k] - c[k]; } } tex.needsUpdate = true; };
  const log = { x: 9, v: 0 };
  return {
    G, parts, tex, N, cells, HIT: [HX, HY, 0], set onHit(f) { onHit = f; }, get live() { return live; }, get count() { return B.length; }, get awake() { return live && asleep < B.length; }, get head() { return head; },
    // s: { size(d) かけらの大きさ, out(d) 飛び出す速さ, push 撞木に押される速さ, pick(区画) 外れるか, rho, e はね返り, vBreak 床で割れる速さ }
    start(s) { spec = s; ident(); hist = []; time = recT = 0; live = true; asleep = 0; crack.length = 0; bell.updateWorldMatrix(true, false); bell.matrixWorld.decompose(bp, bq, bs);
      const go = [], stay = []; cells.forEach((c, i) => (s.pick(c, i) ? go : stay).push(i)); B = group(go, s.size).map(l => make(l)); const q0 = [bq.x, bq.y, bq.z, bq.w];
      for (const b of B) { rot(q0, ...b.c, b.x); b.x[0] += bp.x; b.x[1] += bp.y; b.x[2] += bp.z; b.q = [...q0]; const r = hypot(b.c[0], b.c[2]) || 1, d = hypot(b.c[0] - HX, b.c[1] - HY, b.c[2]), v = s.out(d) * (1.75 * Math.random() - .55), k = s.push * exp(-((d / .13) ** 2)), sz = sqrt(b.m / TW); b.v = [b.c[0] / r * v - k, (Math.random() - .4) * v * .5, b.c[2] / r * v + (Math.random() - .5) * v * .5]; b.w = [0, 0, 0].map(() => (Math.random() - .5) * min(9, (.5 + 1.4 * (abs(v) + k)) / sz)); }
      G.visible = true; return B.length; },
    step(dt, lx, lv) { if (!live) return false; if (dt <= 0) return false; time += dt; log.x = lx; log.v = lv; if (asleep < B.length) { const n = max(3, Math.ceil(dt / .0045)); broad(dt); for (let i = 0; i < n; i++) sub(dt / n, log);
        if (crack.length) { const seen = new Set(); for (const [b, v] of crack) { if (seen.has(b)) continue; seen.add(b); b.dead = true; const s = sqrt(b.m / TW) * min(.62, max(.22, .62 * spec.vBreak / v)); for (const l of group(b.ids, () => s)) { const c = make(l, b); c.cut = b.cut + 1; for (let k = 0; k < 3; k++) { c.v[k] = c.v[k] * .7 + (Math.random() - .5) * .16 * v * (k === 1 ? .6 : 1); c.w[k] += (Math.random() - .5) * 5; } B.push(c); } } crack.length = 0; B = B.filter(b => !b.dead); }
        asleep = 0; for (const b of B) { const e = b.v[0] ** 2 + b.v[1] ** 2 + b.v[2] ** 2 + .004 * (b.w[0] ** 2 + b.w[1] ** 2 + b.w[2] ** 2); b.rest = e < .02 && b.ground ? b.rest + dt : 0; if (b.rest > .35 || time > 6) { b.sleep = true; b.v.fill(0); b.w.fill(0); } if (b.sleep) asleep++; }
        write(); recT += dt; if (recT > .03 || !hist.length) { recT = 0; hist.push(FX.slice()); if (hist.length > 220) hist = hist.filter((_, i) => i % 2 === 0); } head = hist.length - 1; return true; } return false; },
    play(h) { if (!hist.length) return; head = min(hist.length - 1, max(0, h)); const a = head | 0, b = min(hist.length - 1, a + 1), t = head - a, A = hist[a], C = hist[b], z = min(1, head / 2); for (let i = 0; i < N; i++) { const k = i * 4, p = (N + i) * 4, s = A[k] * C[k] + A[k + 1] * C[k + 1] + A[k + 2] * C[k + 2] + A[k + 3] * C[k + 3] < 0 ? -1 : 1; let l = 0; for (let j = 0; j < 4; j++) { let v = A[k + j] + (C[k + j] * s - A[k + j]) * t; v = j < 3 ? v * z : 1 - (1 - v) * z; FX[k + j] = v; l += v * v; } l = 1 / sqrt(l); for (let j = 0; j < 4; j++) FX[k + j] *= l; for (let j = 0; j < 3; j++) FX[p + j] = (A[p + j] + (C[p + j] - A[p + j]) * t) * z; } tex.needsUpdate = true; },
    reset() { live = false; B = []; hist = []; head = 0; G.visible = false; ident(); }
  };
};
