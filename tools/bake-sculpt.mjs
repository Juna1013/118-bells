// 竜頭（双頭の龍）と鬼瓦を距離関数（SDF）で彫刻し、surface nets でメッシュ化して sculpt-data.js に書き出す。
// 単位は cm。 実行: node tools/bake-sculpt.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const { hypot, abs, max, min, sqrt, atan2, floor, PI, cos, sin, exp } = Math;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const mix = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);

const ell = (x, y, z, c, r) => {
  const px = (x - c[0]) / r[0], py = (y - c[1]) / r[1], pz = (z - c[2]) / r[2];
  const k0 = hypot(px, py, pz), k1 = hypot(px / r[0], py / r[1], pz / r[2]);
  return k1 < 1e-9 ? -min(...r) : k0 * (k0 - 1) / k1;
};
const sph = (x, y, z, c, r) => hypot(x - c[0], y - c[1], z - c[2]) - r;
const cap = (x, y, z, a, b, ra, rb) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1);
  return hypot(px - bx * h, py - by * h, pz - bz * h) - mix(ra, rb, h);
};
// 先細りのベジェ管。外接球で早期打ち切り
function horn(pts, ra, rb, n = 14, flat = 1) {
  const P = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t, q = [0, 0, 0];
    if (pts.length === 3) { for (let k = 0; k < 3; k++) q[k] = u * u * pts[0][k] + 2 * u * t * pts[1][k] + t * t * pts[2][k]; }
    else for (let k = 0; k < 3; k++) q[k] = u * u * u * pts[0][k] + 3 * u * u * t * pts[1][k] + 3 * u * t * t * pts[2][k] + t * t * t * pts[3][k];
    P.push(q);
  }
  const c = [0, 1, 2].map(k => P.reduce((s, p) => s + p[k], 0) / P.length);
  const R = max(...P.map(p => hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]))) + max(ra, rb);
  return (x, y, z) => {
    const far = hypot(x - c[0], y - c[1], z - c[2]) - R;
    if (far > 1.5) return far;
    let d = 1e9;
    for (let i = 0; i < n; i++) d = min(d, cap(x, y, z * 1, P[i], P[i + 1], mix(ra, rb, i / n), mix(ra, rb, (i + 1) / n)));
    return d * flat;
  };
}

/* ───────── 竜頭 ───────── */
function dragon() {
  // 頭部ローカル座標: u=鼻先方向（下・外）, v=額の方向, z=左右
  const H = [12.2, 11.4], ul = hypot(0.30, 0.954), U = [0.30 / ul, -0.954 / ul], V = [0.954 / ul, 0.30 / ul];

  // 胴（頭の後ろから中央へ立ち上がるアーチ）
  const B0 = [12.0, 13.2], B1 = [12.6, 21.2], B2 = [6.0, 22.0], B3 = [-1.2, 20.6], N = 48, C = [];
  let S = 0;
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t;
    const p = [0, 1].map(k => u * u * u * B0[k] + 3 * u * u * t * B1[k] + 3 * u * t * t * B2[k] + t * t * t * B3[k]);
    if (i) S += hypot(p[0] - C[i - 1][0], p[1] - C[i - 1][1]);
    C.push([p[0], p[1], S]);
  }
  const scale = (s, phi, r) => {              // 重なり鱗
    const p = 1.25, q = 1.5, nCol = max(6, Math.round(2 * PI * r / q)), b = phi / (2 * PI) * nCol, a = s / p;
    const j0 = floor(a) + 1;
    for (let j = j0; j > j0 - 3; j--) {
      const off = (j & 1) * 0.5, dy = b - off - Math.round(b - off), dx = a - j + 0.95, rr = hypot(dx * 0.86, dy * 1.25);
      if (rr < 0.80 && dx > -0.05) {
        const e = clamp((0.80 - rr) / 0.16, 0, 1);
        return 0.30 * dx * e + 0.05 * e - 0.05 * exp(-(dy * dy) * 260) * clamp(dx, 0, 1);
      }
    }
    return -0.06;
  };
  const body = (x, y, z) => {
    let best = 1e9, bi = 0, bh = 0;
    for (let i = 0; i < N; i++) {
      const a = C[i], b = C[i + 1], bx = b[0] - a[0], by = b[1] - a[1];
      const h = clamp(((x - a[0]) * bx + (y - a[1]) * by) / (bx * bx + by * by), 0, 1);
      const d = (x - a[0] - bx * h) ** 2 + (y - a[1] - by * h) ** 2;
      if (d < best) { best = d; bi = i; bh = h; }
    }
    const a = C[bi], b = C[bi + 1], s = mix(a[2], b[2], bh), tx = (b[0] - a[0]), ty = (b[1] - a[1]), l = hypot(tx, ty);
    const nx = ty / l, ny = -tx / l;                   // 外向き
    const o = (x - mix(a[0], b[0], bh)) * nx + (y - mix(a[1], b[1], bh)) * ny;
    const r = 3.25 + 0.35 * sin(s / S * PI), rr = hypot(o, z * 0.92);
    const ax = max(0, abs((x - mix(a[0], b[0], bh)) * tx + (y - mix(a[1], b[1], bh)) * ty) / l - 0.02);  // 端の丸め
    const d = hypot(rr, ax) - r;
    if (d > 1.2) return d * 0.9;
    const phi = atan2(z, o);                           // 0=背, π=腹
    let h = abs(phi) < 2.25 ? scale(s, phi, r) : 0.24 * abs(sin(s * 1.75)) ** 0.5 - 0.06;   // 腹は蛇腹
    h *= clamp((s - 0.2) / 1.5, 0, 1);
    return (d - h) * 0.8;
  };
  // 背びれ
  const fins = [];
  for (let i = 0; i < 9; i++) {
    const s = 3.2 + i * 1.75; let k = 0; while (k < N - 1 && C[k + 1][2] < s) k++;
    const a = C[k], b = C[k + 1], l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [t[1], -t[0]];
    if (a[0] < 3.4) continue;
    const q = (o, f) => [a[0] + n[0] * o + t[0] * f, a[1] + n[1] * o + t[1] * f, 0];
    fins.push(horn([q(2.8, 0), q(4.8, 0.1), q(5.7, 1.9)], 0.85, 0.12, 8));
  }

  // 頭まわりの付属（ローカル座標、z>0 側のみ。左右対称）
  const horns = [
    horn([[-1.2, 3.0, 1.7], [-4.2, 6.6, 2.4], [-8.2, 5.2, 3.6], [-10.4, 7.4, 4.0]], 1.05, 0.22, 18),
    horn([[-5.0, 5.7, 2.75], [-6.6, 7.2, 3.0], [-7.6, 8.9, 2.6]], 0.55, 0.16, 8),
  ];
  const brow = horn([[-0.4, 3.5, 3.9], [2.2, 5.7, 3.4], [5.0, 3.9, 0.9]], 0.62, 0.42, 12);
  const browTufts = [0, 1, 2].map(i => horn([[0.2 + i * .9, 4.1 + i * .28, 3.75 - i * .3], [-1.0 + i * .7, 5.2 + i * .3, 4.5 - i * .3], [-2.2 + i * .7, 5.2 + i * .5, 4.6 - i * .4]], 0.42, 0.10, 6));
  const lip = horn([[1.2, -0.6, 3.5], [4.8, 1.5, 3.5], [8.8, 0.5, 1.7]], 0.62, 0.5, 14);
  const lipL = horn([[1.0, -1.9, 3.2], [4.6, -2.7, 2.9], [7.8, -2.8, 1.0]], 0.48, 0.4, 12);
  const whisk = horn([[8.2, 2.4, 2.0], [7.4, 3.2, 5.6], [2.4, 1.6, 6.0], [-0.6, 3.2, 6.5]], 0.46, 0.14, 18);
  const ear = horn([[-0.8, 1.6, 3.7], [-2.6, 2.6, 5.4], [-4.8, 2.7, 5.6]], 0.95, 0.18, 10);
  const mane = [];
  for (let i = 0; i < 7; i++) {
    const f = i / 6, v0 = mix(2.2, -3.4, f), z0 = mix(3.3, 2.4, f * f);
    mane.push(horn([[mix(-1.4, 0.6, f), v0, z0], [-3.6, v0 - 0.4, z0 + 1.7], [-5.4 + f, v0 + 0.9, z0 + 1.5], [mix(-7.6, -4.4, f), v0 - 0.7, z0 + 1.0 - f * .6]], 0.82, 0.10, 14));
    mane.push(horn([[mix(-0.4, 1.4, f), v0 - .4, z0 + .2], [-2.0, v0 - 1.0, z0 + 1.9], [-3.2 + f, v0 - .1, z0 + 2.0]], 0.60, 0.10, 9));
  }
  const beard = [0, 1, 2].map(i => horn([[5.8 - i * 1.7, -3.6 + i * .1, 0.7 + i * .7], [4.6 - i * 1.7, -5.0, 1.0 + i * .8], [2.6 - i * 1.6, -4.9, 0.8 + i * .9]], 0.55, 0.10, 8));
  const teethU = [], teethL = [];
  for (let i = 0; i < 6; i++) { const f = i / 5, u = mix(2.6, 8.2, f), z = mix(3.0, 1.7, f * f); teethU.push([[u, 0.9 - f * .1, z], [u + .05, -0.35, z * .97]]); teethL.push([[u - .5, -2.3, z * .86], [u - .5, -1.35, z * .84]]); }

  const head = (x, y, zz) => {
    const u = (x - H[0]) * U[0] + (y - H[1]) * U[1], v = (x - H[0]) * V[0] + (y - H[1]) * V[1], z = abs(zz);
    const far = hypot(u - 0.5, v - 1.2, z) - 14; if (far > 2) return far;
    let d = ell(u, v, z, [-0.4, 0.4, 0], [4.7, 3.9, 4.0]);
    d = smin(d, cap(u, v, z, [1.5, 1.3, 0], [7.6, 1.5, 0], 3.35, 2.25), 1.4);       // 上顎
    d = smin(d, ell(u, v, z, [1.0, -0.8, 2.3], [2.4, 1.9, 1.9]), 0.8);               // 頬
    d = smin(d, ell(u, v, z, [8.6, 2.5, 0], [1.6, 1.5, 2.1]), 0.7);                  // 鼻
    d = smin(d, sph(u, v, z, [8.7, 3.2, 1.35], 1.05), 0.35);                         // 小鼻
    d = smax(d, -sph(u, v, z, [9.7, 3.5, 1.55], 0.52), 0.25);
    for (let i = 0; i < 4; i++) d = smin(d, cap(u, v, z, [4.9 + i * .85, 3.75 - i * .1, 0], [4.7 + i * .85, 2.9, 2.1 - i * .12], 0.42, 0.2), 0.3); // 鼻梁の皺
    d = smax(d, -ell(u, v, z, [6.4, -0.75, 0], [5.4, 1.25, 4.6]), 0.5);              // 口腔
    d = smin(d, cap(u, v, z, [0.8, -2.0, 0], [6.9, -3.05, 0], 2.0, 1.35), 0.5);      // 下顎
    d = smin(d, cap(u, v, z, [1.5, -1.2, 0], [7.4, -1.1, 0], 0.95, 0.55), 0.3);      // 舌
    for (let i = 0; i < 3; i++) d = smin(d, cap(u, v, z, [1.6 - i * 1.5, 4.25 - i * .12, 0], [0.4 - i * 1.5, 3.75 - i * .2, 1.5], 0.62, 0.3), 0.35); // 額の隆起
    d = smin(d, lip(u, v, z), 0.35); d = smin(d, lipL(u, v, z), 0.3);
    d = smax(d, -sph(u, v, z, [2.6, 3.4, 2.75], 1.45), 0.3);                         // 眼窩
    d = smin(d, brow(u, v, z), 0.4);
    for (const f of browTufts) d = smin(d, f(u, v, z), 0.2);
    let eye = sph(u, v, z, [2.65, 3.15, 2.62], 1.28);
    eye = smax(eye, -sph(u, v, z, [3.0, 4.1, 3.55], 0.36), 0.12);                    // 瞳
    d = smin(d, eye, 0.08);
    d = smin(d, horn2(u, v, z), 0.4);
    d = smin(d, ear(u, v, z), 0.4);
    for (const f of mane) d = smin(d, f(u, v, z), 0.22);
    for (const f of beard) d = smin(d, f(u, v, z), 0.25);
    d = smin(d, whisk(u, v, z), 0.2);
    for (const [a, b] of teethU) d = smin(d, cap(u, v, z, a, b, 0.42, 0.16), 0.1);
    for (const [a, b] of teethL) d = smin(d, cap(u, v, z, a, b, 0.36, 0.14), 0.1);
    d = smin(d, cap(u, v, z, [7.4, 0.6, 1.95], [7.1, -1.9, 1.75], 0.55, 0.10), 0.12); // 牙
    d = smin(d, cap(u, v, z, [6.5, -2.6, 1.5], [6.8, -0.4, 1.85], 0.48, 0.10), 0.12);
    return d;
  };
  const horn2 = (u, v, z) => { let d = horns[0](u, v, z) - 0.05 * sin(u * 5.2) * (u < -2 ? 1 : 0); return min(d, horns[1](u, v, z)); };

  // 火焔宝珠と蓮台
  const flames = [
    horn([[2.2, 24.0, 0], [5.6, 25.6, 0], [2.8, 29.4, 0], [4.6, 32.0, 0]], 1.05, 0.10, 16),
    horn([[1.8, 25.2, 0], [4.0, 28.6, 0], [0.9, 31.6, 0], [1.5, 35.6, 0]], 1.0, 0.08, 16),
    horn([[3.4, 24.6, 0], [6.6, 25.4, 0], [6.0, 27.4, 0], [7.2, 28.9, 0]], 0.75, 0.08, 12),
    horn([[1.0, 24.4, 2.2], [2.8, 26.2, 3.6], [1.0, 28.8, 2.6], [1.7, 31.2, 2.2]], 0.62, 0.08, 12),
    horn([[0, 30.0, 0], [0, 32.0, 0], [0, 36.4, 0]], 1.0, 0.10, 10),
  ];
  const jewel = (x, y, zz) => {
    const z = abs(zz), ax = abs(x);
    if (y < 20) return 6;
    let d = sph(x, y, z, [0, 27.0, 0], 2.75);
    d = smin(d, cap(x, y, z, [0, 28.6, 0], [0, 30.8, 0], 1.5, 0.15), 1.0);
    const r = hypot(x, z), a = atan2(z, x);
    for (let k = 0; k < 2; k++) {                                                      // 二重の蓮弁
      const nP = 8, w = 2 * PI / nP, aa = a + k * w / 2, da = aa - Math.round(aa / w) * w;
      const yy = y - (22.9 + k * .95), R = 3.15 + 0.5 * k * -1 + 0.35 * yy, pr = r * cos(da), pt = r * sin(da);
      let p = hypot((pr - R) / 0.62, pt / 1.28, (yy - 0.55) / 1.35); p = (p - 1) * 0.6;
      d = smin(d, p, 0.12);
    }
    d = smin(d, max(r - 2.9, abs(y - 22.7) - 1.1), 0.3);
    for (const f of flames) d = smin(d, f(ax, y, z), 0.25);
    return d;
  };
  const f = (x, y, z) => {
    x = abs(x);
    let d = smin(body(x, y, z), head(x, y, z), 0.7);
    for (const q of fins) d = smin(d, q(x, y, z), 0.25);
    d = smin(d, jewel(x, y, z), 0.35);
    d = smin(d, ell(x, y, z, [14.0, 0.9, 0], [5.6, 1.9, 4.9]), 0.5);                  // 笠形への座
    return d;
  };
  return { f, box: [[0, 22.5], [-1.8, 37.4], [0, 9.2]], mir: 'xz' };
}

/* ───────── 鬼瓦 ───────── 幅約46cm、正面 +z */
function oni() {
  const hornO = horn([[5.2, 13.5, 3.0], [8.6, 17.5, 4.4], [7.6, 22.5, 4.2]], 2.0, 0.35, 12);
  const brow = horn([[1.2, 7.6, 7.6], [5.0, 11.6, 7.4], [10.4, 10.6, 4.6]], 1.5, 0.8, 12);
  const lip = horn([[0, -3.1, 8.0], [5.5, -1.2, 7.6], [9.2, -4.4, 4.6]], 0.95, 0.7, 12);
  const lipL = horn([[0, -8.6, 7.0], [5.0, -8.6, 6.6], [9.0, -5.2, 4.6]], 1.0, 0.7, 12);
  const curls = [];
  for (let i = 0; i < 6; i++) { const a = mix(1.15, -1.0, i / 5), c = cos(a), s = sin(a); curls.push(horn([[9.5 * c, 1 + 10.5 * s, 2.6], [15 * c, 1 + 13 * s, 3.8], [17.5 * c - 1.5 * s, 1 + 14 * s + 3.4, 2.8], [14.6 * c, 1 + 13 * s + 4.6, 2.2]], 2.0, 0.6, 14)); }
  const f = (xx, y, z) => {
    const x = abs(xx);
    let d = smax(ell(x, y, z, [0, 0.5, 0], [21.5, 17.5, 3.0]), -z - 1.4, 0.4);
    d = smin(d, max(x - 20 + (y + 14) * 0.12, abs(y + 13) - 4.5, abs(z - 0.2) - 1.6), 0.8);
    d = smin(d, ell(x, y, z, [0, 1.5, 1.4], [11.2, 12.2, 6.2]), 1.2);
    d = smin(d, ell(x, y, z, [5.6, 0.2, 5.4], [3.6, 3.0, 2.6]), 1.0);
    d = smin(d, ell(x, y, z, [0, 1.6, 7.6], [2.0, 3.2, 2.4]), 0.8);
    d = smin(d, sph(x, y, z, [1.9, 0.3, 8.0], 1.5), 0.5);
    d = smax(d, -sph(x, y, z, [1.9, -0.3, 9.5], 0.6), 0.2);
    d = smax(d, -sph(x, y, z, [4.9, 6.6, 7.9], 2.4), 0.4);
    d = smin(d, smax(sph(x, y, z, [4.8, 6.4, 6.0], 2.3), -sph(x, y, z, [4.5, 6.2, 8.5], 0.7), 0.2), 0.15);
    d = smin(d, brow(x, y, z), 0.6);
    d = smax(d, -ell(x, y, z, [0, -5.6, 7.6], [7.4, 2.5, 4.2]), 0.4);
    d = smin(d, lip(x, y, z), 0.5); d = smin(d, lipL(x, y, z), 0.5);
    for (let i = 0; i < 4; i++) d = smin(d, cap(x, y, z, [0.95 + i * 1.75, -3.5 - i * .05, 6.9 - i * .5], [0.95 + i * 1.75, -5.2, 7.0 - i * .5], 0.85, 0.55), 0.15);
    d = smin(d, cap(x, y, z, [5.4, -3.2, 7.2], [5.9, -8.4, 7.2], 1.0, 0.18), 0.15);
    d = smin(d, hornO(x, y, z), 0.7);
    for (const c of curls) d = smin(d, c(x, y, z), 0.3);
    return d;
  };
  return { f, box: [[0, 24], [-19, 25], [-3, 12]], mir: 'x' };
}

/* ───────── surface nets ───────── */
function mesh({ f, box, mir }, h) {
  const org = box.map(([a], k) => (k === 0 || (k === 2 && mir === 'xz')) ? -h / 2 : a);
  const n = box.map(([, b], k) => Math.ceil((b - org[k]) / h) + 1), [nx, ny, nz] = n;
  const F = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[id(i, j, k)] = f(org[0] + i * h, org[1] + j * h, org[2] + k * h);
  const V = new Int32Array(nx * ny * nz).fill(-1), P = [], T = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let c = 0, sx = 0, sy = 0, sz = 0;
    const g = (a, b) => { // a,b: コーナー番号
      const fa = F[id(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2))], fb = F[id(i + (b & 1), j + (b >> 1 & 1), k + (b >> 2))];
      if ((fa < 0) === (fb < 0)) return; const t = fa / (fa - fb); c++;
      sx += mix(a & 1, b & 1, t); sy += mix(a >> 1 & 1, b >> 1 & 1, t); sz += mix(a >> 2, b >> 2, t);
    };
    g(0, 1); g(2, 3); g(4, 5); g(6, 7); g(0, 2); g(1, 3); g(4, 6); g(5, 7); g(0, 4); g(1, 5); g(2, 6); g(3, 7);
    if (!c) continue;
    V[id(i, j, k)] = P.length / 3;
    let X = org[0] + (i + sx / c) * h, Z = org[2] + (k + sz / c) * h;
    if (i === 0) X = 0; if (k === 0 && mir === 'xz') Z = 0;
    P.push(X, org[1] + (j + sy / c) * h, Z);
  }
  const quad = (a, b, c, d, flip) => { if (min(a, b, c, d) < 0) return; flip ? T.push(a, c, b, a, d, c) : T.push(a, b, c, a, c, d); };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const s = F[id(i, j, k)] < 0;
    if (j && k && s !== F[id(i + 1, j, k)] < 0) quad(V[id(i, j - 1, k - 1)], V[id(i, j, k - 1)], V[id(i, j, k)], V[id(i, j - 1, k)], !s);
    if (i && k && s !== F[id(i, j + 1, k)] < 0) quad(V[id(i - 1, j, k - 1)], V[id(i - 1, j, k)], V[id(i, j, k)], V[id(i, j, k - 1)], !s);
    if (i && j && s !== F[id(i, j, k + 1)] < 0) quad(V[id(i - 1, j - 1, k)], V[id(i, j - 1, k)], V[id(i, j, k)], V[id(i - 1, j, k)], !s);
  }
  const nv = P.length / 3, Nn = new Int8Array(nv * 3), AO = new Uint8Array(nv), e = h * 0.45;
  for (let i = 0; i < nv; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e);
    const l = hypot(a, b, c) || 1; a /= l; b /= l; c /= l;
    Nn[i * 3] = a * 127; Nn[i * 3 + 1] = b * 127; Nn[i * 3 + 2] = c * 127;
    let o = 0, w = 1, W = 0;
    for (const t of [0.35, 0.8, 1.6, 3.0]) { o += w * clamp(f(x + a * t, y + b * t, z + c * t) / t, 0, 1); W += w; w *= 0.8; }
    AO[i] = clamp(o / W, 0, 1) * 255;
  }
  return { P, T, Nn, AO, nv };
}
function pack(name, m, mir) {
  if (m.nv > 65535) throw new Error(name + ': 頂点が多すぎます ' + m.nv);
  const Q = 1 / 0.002, pos = Int16Array.from(m.P, v => Math.round(v * Q / 2)), idx = Uint16Array.from(m.T);
  const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
  console.log(name, '頂点', m.nv, '三角形', m.T.length / 3);
  return { mir, unit: 0.004, pos: b64(pos), nrm: b64(m.Nn), ao: b64(m.AO), idx: b64(idx) };
}
const d = dragon(), o = oni();
const out = { ryuzu: pack('竜頭(1/4)', mesh(d, 0.15), 'xz'), ryuzuS: pack('竜頭・軽量(1/4)', mesh(d, 0.25), 'xz'), oni: pack('鬼瓦(1/2)', mesh(o, 0.42), 'x'), oniS: pack('鬼瓦・軽量(1/2)', mesh(o, 1.0), 'x') };
const file = fileURLToPath(new URL('../sculpt-data.js', import.meta.url));
writeFileSync(file, '// tools/bake-sculpt.mjs が生成。手で編集しない\nwindow.SCULPT=' + JSON.stringify(out) + ';\n');
console.log('→', file);
