// 造形キット: 頂点アキュムレータ、断面スイープ、ノイズ、焼き込みメッシュの展開。単位は m。
window.Kit = (T) => {
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  let seed = 7;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const reseed = s => { seed = s; };

  // 値ノイズ（x 方向に周期 px をとれる）
  const H = new Float32Array(65536); for (let i = 0; i < 65536; i++) H[i] = rnd();
  const hash = (x, y) => H[((x * 374761 + y * 668265) ^ (x * 1447 >> 3)) & 65535];
  const noise = (x, y, px = 0) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = px ? ((xi % px) + px) % px : xi, b = px ? (a + 1) % px : xi + 1;
    return lerp(lerp(hash(a, yi), hash(b, yi), u), lerp(hash(a, yi + 1), hash(b, yi + 1), u), v);
  };
  const fbm = (x, y, px = 0, o = 4) => { let s = 0, w = .5, t = 0; for (let i = 0; i < o; i++) { s += w * noise(x, y, px); t += w; x *= 2; y *= 2; px *= 2; w *= .5; } return s / t; };

  class Acc {                                   // 1マテリアル分の形状をためて1メッシュにする
    constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
    get nv() { return this.p.length / 3; }
    v(p, n, u, v, c) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); typeof c === 'number' ? this.c.push(c, c, c) : this.c.push(c[0], c[1], c[2]); return this.nv - 1; }
    geo(g, m, c = 1) {
      const o = this.nv, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, nm = new T.Matrix3().getNormalMatrix(m), a = V(), b = V();
      for (let i = 0; i < P.count; i++) this.v(a.fromBufferAttribute(P, i).applyMatrix4(m), b.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(), U ? U.getX(i) : 0, U ? U.getY(i) : 0, c);
      const flip = m.determinant() < 0, ix = g.index ? g.index.array : [...Array(P.count).keys()];
      for (let i = 0; i < ix.length; i += 3) flip ? this.i.push(o + ix[i], o + ix[i + 2], o + ix[i + 1]) : this.i.push(o + ix[i], o + ix[i + 1], o + ix[i + 2]);
      return this;
    }
    // f(a,b)->{p,n?,c?}。a:0..1, b:0..1 の格子面。法線は数値微分
    grid(na, nb, f, c = 1, flip = false) {
      const o = this.nv, e = 1e-3;
      for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) {
        const a = i / na, b = j / nb, q = f(a, b); let n = q.n;
        if (!n) { const p1 = f(a + e, b).p, p0 = f(a - e, b).p, q1 = f(a, b + e).p, q0 = f(a, b - e).p; n = p1.sub(p0).cross(q1.sub(q0)).normalize(); if (flip) n.negate(); }
        this.v(q.p, n, q.u ?? a, q.v ?? b, q.c ?? c);
      }
      for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) { const k = o + j * (na + 1) + i, l = k + na + 1; flip ? this.i.push(k, l, k + 1, k + 1, l, l + 1) : this.i.push(k, k + 1, l, k + 1, l + 1, l); }
      return this;
    }
    // 断面 prof([a,b]反時計回り) を frames({p,x,y,s?}) に沿って掃く
    sweep(prof, frames, { smooth: sm = false, closed = true, caps = true, c = 1, uv = 1 } = {}) {
      const n = prof.length, segs = closed ? n : n - 1, en = [];
      for (let i = 0; i < segs; i++) { const a = prof[i], b = prof[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; en.push([(b[1] - a[1]) / l, -(b[0] - a[0]) / l, l]); }
      const vn = prof.map((_, i) => { const a = en[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = en[Math.min(i, segs - 1)], x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; });
      const P = (f, q) => f.p.clone().addScaledVector(f.x, q[0] * (f.s ?? 1)).addScaledVector(f.y, q[1] * (f.s ?? 1) * (f.sy ?? 1));
      const D = (f, q) => V(0, 0, 0).addScaledVector(f.x, q[0]).addScaledVector(f.y, q[1]);
      let L = 0; const len = frames.map((f, i) => i ? (L += f.p.distanceTo(frames[i - 1].p)) : 0), off = rnd() * 7, off2 = rnd() * 3;
      let across = off2;
      for (let s = 0; s < segs; s++) {
        const a = prof[s], b = prof[(s + 1) % n], na = sm ? vn[s] : en[s], nb = sm ? vn[(s + 1) % n] : en[s], o = this.nv;
        frames.forEach((f, k) => { this.v(P(f, a), D(f, na), (len[k] + off) * uv, across * uv, c); this.v(P(f, b), D(f, nb), (len[k] + off) * uv, (across + en[s][2]) * uv, c); });
        across += en[s][2];
        for (let k = 0; k < frames.length - 1; k++) { const q = o + k * 2; this.i.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      }
      if (closed && caps) {
        const tri = T.ShapeUtils.triangulateShape(prof.map(q => new T.Vector2(q[0], q[1])), []);
        for (const [f, sgn] of [[frames[0], -1], [frames[frames.length - 1], 1]]) {
          const o = this.nv, N = V().crossVectors(f.x, f.y).multiplyScalar(sgn);
          for (const q of prof) this.v(P(f, q), N, q[0] * 2 + off, q[1] * 2, c);
          for (const t of tri) { const ccw = (prof[t[1]][0] - prof[t[0]][0]) * (prof[t[2]][1] - prof[t[0]][1]) - (prof[t[1]][1] - prof[t[0]][1]) * (prof[t[2]][0] - prof[t[0]][0]) > 0; (ccw === (sgn > 0)) ? this.i.push(o + t[0], o + t[1], o + t[2]) : this.i.push(o + t[0], o + t[2], o + t[1]); }
        }
      }
      return this;
    }
    beam(A, B, w, h, { ch = .008, up = V(0, 1, 0), c = lerp(.82, 1.08, rnd()), s1 = 1 } = {}) {
      return this.sweep(rect(w, h, ch), line([A, B], up).map((f, i) => (i && (f.s = s1), f)), { c });
    }
    tube(pts, r, { n = 10, up, c = 1, taper = () => 1, caps = true, uv = 1 } = {}) {
      const fr = line(pts, up || V(.013, 1, .021)); fr.forEach((f, i) => f.s = taper(i / (pts.length - 1)));
      return this.sweep(circle(r, n), fr, { smooth: true, c, caps, uv });
    }
    lathe(pts, seg, m, { c = 1, flat = false, sharp = 0 } = {}) {  // pts:[r,y]
      let g = new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg);
      if (flat) { g = g.toNonIndexed(); g.computeVertexNormals(); }
      return this.geo(g, m || new T.Matrix4(), c);
    }
    build(mat) {
      const { p, n, i: I } = this, bad = new Set(); this.fixed = 0;           // 退化した法線を面法線から復元（NaN 防止）
      for (let k = 0; k < n.length; k += 3) { const l = Math.hypot(n[k], n[k + 1], n[k + 2]); if (!(l > .5)) { bad.add(k / 3); n[k] = n[k + 1] = n[k + 2] = 0; } }
      if (bad.size) { const a = V(), b = V(), c = V();
        for (let t = 0; t < I.length; t += 3) { if (!bad.has(I[t]) && !bad.has(I[t + 1]) && !bad.has(I[t + 2])) continue; a.fromArray(p, I[t] * 3); b.fromArray(p, I[t + 1] * 3).sub(a); c.fromArray(p, I[t + 2] * 3).sub(a); b.cross(c); for (let k = 0; k < 3; k++) if (bad.has(I[t + k])) { const j = I[t + k] * 3; n[j] += b.x; n[j + 1] += b.y; n[j + 2] += b.z; } }
        for (const v of bad) { const j = v * 3, l = Math.hypot(n[j], n[j + 1], n[j + 2]); if (l > 1e-14) { n[j] /= l; n[j + 1] /= l; n[j + 2] /= l; } else { n[j] = n[j + 2] = 0; n[j + 1] = 1; } } }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i);
      const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
    }
  }
  const rect = (w, h, c = .008) => { w /= 2; h /= 2; return c ? [[-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c]] : [[-w, -h], [w, -h], [w, h], [-w, h]]; };
  const circle = (r, n) => Array.from({ length: n }, (_, i) => [r * Math.cos(i / n * 2 * Math.PI), r * Math.sin(i / n * 2 * Math.PI)]);
  const line = (pts, up) => pts.map((p, i) => {
    const d = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize(), x = V().crossVectors(up, d).normalize(), y = V().crossVectors(d, x);
    return { p, x, y };
  });
  const at = (x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? V(...s) : V(s, s, s));
  // 角を丸めた石
  const stone = (w, h, l, r = .03, jit = 0) => {
    const g = new T.BoxGeometry(w, h, l, 5, 4, 5), P = g.attributes.position, N = g.attributes.normal, a = V(), b = V(), k = [rnd() * 9, rnd() * 9];
    for (let i = 0; i < P.count; i++) {
      a.fromBufferAttribute(P, i);
      const q = [w, h, l].map((s, j) => { const lim = s / 2 - r, v = a.getComponent(j), t = v / (s / 2); return Math.abs(t) > .99 ? Math.sign(v) * lim : clamp(v * 1.45, -lim, lim); });
      b.copy(a).sub(V(...q)); b.x = Math.abs(a.x) > w / 2 - 1e-4 ? b.x : 0; b.y = Math.abs(a.y) > h / 2 - 1e-4 ? b.y : 0; b.z = Math.abs(a.z) > l / 2 - 1e-4 ? b.z : 0;
      b.normalize(); N.setXYZ(i, b.x, b.y, b.z);
      const j = r + jit * (noise(q[0] * 9 + k[0] + q[2] * 5, q[1] * 9 + k[1]) - .5);
      P.setXYZ(i, q[0] + b.x * j, q[1] + b.y * j, q[2] + b.z * j);
    }
    return g;
  };
  // sculpt-data.js の対称メッシュを展開（頂点色は AO を col(ao,x,y,z) で変換）
  const sculpt = (S, col, scale = .01) => {
    const dec = (s, A) => { const b = Uint8Array.from(atob(s), c => c.charCodeAt(0)); return new A(b.buffer); };
    const p = dec(S.pos, Int16Array), n = dec(S.nrm, Int8Array), ao = dec(S.ao, Uint8Array), ix = dec(S.idx, Uint16Array), a = new Acc(), k = S.unit * scale, nv = ao.length;
    const sides = S.mir === 'xz' ? [[1, 1], [-1, 1], [1, -1], [-1, -1]] : [[1, 1], [-1, 1]], g = new T.BufferGeometry(), m = sides.length;
    const P = new Float32Array(nv * 3 * m), N = new Float32Array(nv * 3 * m), C = new Float32Array(nv * 3 * m), U = new Float32Array(nv * 2 * m), I = new Uint32Array(ix.length * m);
    sides.forEach(([sx, sz], s) => {
      const o = s * nv;
      for (let i = 0; i < nv; i++) {
        const j = (o + i) * 3, x = p[i * 3] * k * sx, y = p[i * 3 + 1] * k, z = p[i * 3 + 2] * k * sz, l = Math.hypot(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]) || 1;
        P[j] = x; P[j + 1] = y; P[j + 2] = z; N[j] = n[i * 3] / l * sx; N[j + 1] = n[i * 3 + 1] / l; N[j + 2] = n[i * 3 + 2] / l * sz;
        const c = col(ao[i] / 255, x, y, z); C[j] = c[0]; C[j + 1] = c[1]; C[j + 2] = c[2]; U[(o + i) * 2] = x * 2; U[(o + i) * 2 + 1] = y * 2;
      }
      for (let i = 0; i < ix.length; i += 3) { const q = s * ix.length + i, f = sx * sz < 0; I[q] = o + ix[i]; I[q + 1] = o + ix[i + (f ? 2 : 1)]; I[q + 2] = o + ix[i + (f ? 1 : 2)]; }
    });
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setIndex(new T.BufferAttribute(I, 1));
    return g;
  };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tex = (c, { srgb = false, rep = true, aniso = 8 } = {}) => { const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = aniso; return t; };
  // 高さ場 → 法線マップ
  const normalCanvas = (h, w, hh, k) => {
    const c = canvas(w, hh), x = c.getContext('2d'), im = x.createImageData(w, hh), d = im.data;
    for (let j = 0; j < hh; j++) { const u = Math.max(0, j - 1) * w, v = Math.min(hh - 1, j + 1) * w, r = j * w; for (let i = 0; i < w; i++) {
      const dx = (h[r + (i + 1) % w] - h[r + (i + w - 1) % w]) * k, dy = (h[v + i] - h[u + i]) * k, l = 127.5 / Math.sqrt(dx * dx + dy * dy + 1), q = (r + i) * 4;
      d[q] = 127.5 - dx * l; d[q + 1] = 127.5 + dy * l; d[q + 2] = 127.5 + l; d[q + 3] = 255;
    } }
    x.putImageData(im, 0, 0); return c;
  };
  return { T, V, lerp, clamp, smooth, rnd, reseed, noise, fbm, Acc, rect, circle, line, at, stone, sculpt, canvas, tex, normalCanvas };
};
