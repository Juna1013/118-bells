// 鐘楼（四脚・入母屋造・本瓦葺・二軒繁垂木）と撞木。床面 y=0、地面 y=GY。撞木は +x 側。
window.buildShoro = (K, M) => {
  const { T, V, lerp, clamp, smooth, rnd, noise, Acc, rect, circle, line, at, stone, sculpt } = K, { PI, sin, cos, abs, hypot, sqrt, min, max } = Math;
  const G = new T.Group(); G.name = '鐘楼';
  const wood = new Acc(), white = new Acc(), tile = new Acc(), rock = new Acc(), iron = new Acc(), rope = new Acc(), GY = -.95;
  const Y = V(0, 1, 0), X = V(1, 0, 0), Z = V(0, 0, 1), beam = (a, b, w, h, o) => wood.beam(V(...a), V(...b), w, h, o);
  const wc = () => lerp(.78, 1.08, rnd());
  // 2D輪郭を厚み t で押し出す（中心 z=0）
  const plate = (acc, pts, holes, t, m, c = 1, bev = .006) => { const s = new T.Shape(pts.map(p => new T.Vector2(...p))); for (const h of holes) s.holes.push(new T.Path(h.map(p => new T.Vector2(...p)))); const g = new T.ExtrudeGeometry(s, { depth: t - 2 * bev, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 1, curveSegments: 10 }); g.translate(0, 0, -t / 2 + bev); acc.geo(g, m, c); };
  const curve = (P, n = 10) => { const s = new T.Path(); s.moveTo(...P[0]); for (const q of P.slice(1)) q.length === 2 ? s.lineTo(...q) : q.length === 4 ? s.quadraticCurveTo(...q) : s.bezierCurveTo(...q); return s.getPoints(n).map(p => [p.x, p.y]); };

  /* ── 石垣基壇 ── */
  const HB = 2.38;
  for (let r = 0; r < 3; r++) for (let s = 0; s < 4; s++) {
    const h = .265, y = GY + .06 + h / 2 + r * h, half = HB + .04 - r * .035, ry = s * PI / 2; let x = -half;
    while (x < half - .02) { let w = lerp(.34, .62, rnd()); if (half - x - w < .26) w = half - x; const g = stone(w - .008, h - .006, .34, .032, .045); rock.geo(g, new T.Matrix4().makeRotationY(ry).multiply(at(x + w / 2, y, half - .15 + (rnd() - .5) * .018, (rnd() - .5) * .01)), lerp(.62, 1.0, rnd())); x += w; }
  }
  rock.geo(new T.BoxGeometry(HB * 2 - .3, .91, HB * 2 - .3), at(0, -.012 - .455, 0), .72);
  for (let s = 0; s < 4; s++) for (let i = 0; i < 4; i++) { const w = (HB * 2 + .06) / 4; rock.geo(stone(w - .006, .15, .40, .022, .012), new T.Matrix4().makeRotationY(s * PI / 2).multiply(at(-HB - .03 + w * (i + .5) - .1, -.072, HB - .14)), lerp(.85, 1.08, rnd())); }
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { // 四半敷
    const q = .56 / sqrt(2), x = (i + j) * q, z = (i - j) * q; if (max(abs(x), abs(z)) > HB - .28) continue; rock.geo(stone(.552, .1, .552, .012, .006), at(x, -.052 + (rnd() - .5) * .004, z, PI / 4), lerp(.7, .95, rnd()));
  }
  for (let i = 0; i < 5; i++) { const y = GY + .19 * i, d = .30; for (const s of [-1, 1]) rock.geo(stone(.80, .19, .36 + .0, .02, .014), at(s * .402, y + .095, HB + .06 + (4.5 - i) * d - d / 2 + .12), lerp(.8, 1, rnd())); }
  for (const s of [-1, 1]) { const g = stone(.24, .17, 1.92, .03, .012); rock.geo(g, at(s * .94, GY + .56, HB + .80, 0, 1, Math.atan2(.95, 1.5)), .92); rock.geo(stone(.30, .34, .34, .035, .01), at(s * .94, GY + .15, HB + 1.60), .95); }

  /* ── 軸部 ── */
  const PB = 1.70, PT = 1.50, HT = 3.04, off = y => lerp(PB, PT, y / HT), S4 = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  for (const [sx, sz] of S4) {
    rock.lathe([[.33, -.02], [.33, .035], [.30, .06], [.235, .085], [.215, .11], [.225, .15], [.215, .175], [1e-3, .176]], 40, at(sx * PB, 0, sz * PB), { c: 1.05 });
    const a = V(sx * PB, .17, sz * PB), n = 26, pts = Array.from({ length: n + 1 }, (_, i) => { const y = lerp(.17, HT, i / n); return V(sx * off(y), y, sz * off(y)); });
    wood.tube(pts, .138, { n: 28, up: Z, c: .95, taper: t => t > .9 ? sqrt(max(0, 1 - ((t - .9) / .1) ** 2 * .32)) : t < .03 ? .96 : 1 });
    iron.tube([V(sx * off(.20), .20, sz * off(.20)), V(sx * off(.29), .29, sz * off(.29))], .1415, { n: 28, up: Z });
  }
  const kibana = curve([[0, -.10], [.07, -.10, .10, -.055], [.13, -.085, .19, -.075], [.27, -.06, .27, .01], [.265, .065, .21, .07], [.17, .07, .165, .035], [.165, .015, .185, .012], [.15, .00, .13, .045], [.12, .10, .06, .10], [0, .10]]);
  const nose = (p, ry, w, s = 1) => plate(wood, kibana, [], w, at(p[0], p[1], p[2], ry, s), 1.0, .008);
  for (const s of [-1, 1]) {
    const a = off(2.42), b = off(2.92);
    beam([-a - .30, 2.42, s * a], [a + .30, 2.42, s * a], .10, .165); beam([s * a, 2.42, -a - .30], [s * a, 2.42, a + .30], .10, .165);   // 飛貫
    beam([-b, 2.92, s * b], [b, 2.92, s * b], .13, .20); beam([s * b, 2.92, -b], [s * b, 2.92, b], .13, .20);                             // 頭貫
    for (const e of [-1, 1]) { nose([e * (b + .12), 2.92, s * b], e > 0 ? 0 : PI, .125); nose([s * b, 2.92, e * (b + .12)], e > 0 ? -PI / 2 : PI / 2, .125); }
    for (const e of [-1, 1]) for (const [x, z, r] of [[e * (a + .17), s * a, 0], [s * a, e * (a + .17), PI / 2]]) wood.geo(new T.BoxGeometry(.045, .26, .035), at(x, 2.42, z, r), .7);  // 楔・込栓
    const q = PT; beam([-q - .27, 3.08, s * q], [q + .27, 3.08, s * q], .31, .085); beam([s * q, 3.081, -q - .27], [s * q, 3.081, q + .27], .31, .085);      // 台輪
  }

  /* ── 組物 ── */
  const block = (x, y, z, w, h) => { const f = [[.72, 0], [.80, .10], [.93, .30], [1, .42], [1, 1]].map(([s, t]) => ({ p: V(x, y + t * h, z), x: V(0, 0, 1), y: V(1, 0, 0), s })); wood.sweep(rect(w, w, .004), f, { c: wc() }); };
  const arm = curve([[-.47, .13], [-.47, .075], [-.455, .012, -.33, 0], [.33, 0], [.455, .012, .47, .075], [.47, .13]], 8);
  const mitsudo = (x, z, r, full = 1) => {
    block(x, 3.122, z, .30, .19); const y = 3.235;
    for (const q of full ? [r, r + PI / 2] : [r]) { plate(wood, arm, [], .108, at(x, y, z, q), wc(), .005); for (const e of [-1, 0, 1]) { if (e === 0 && q !== r) continue; block(x + cos(q) * e * .385, y + .128, z - sin(q) * e * .385, .165, .115); } }
  };
  for (const [sx, sz] of S4) mitsudo(sx * PT, sz * PT, 0);
  const kaeru = curve([[-.40, 0], [-.36, .05, -.30, .055], [-.20, .07, -.13, .16], [-.11, .195, -.07, .195], [.07, .195], [.11, .195, .13, .16], [.20, .07, .30, .055], [.36, .05, .40, 0], [.27, 0], [.20, .02, .10, .10], [.05, .14, 0, .14], [-.05, .14, -.10, .10], [-.20, .02, -.27, 0]]);
  for (let s = 0; s < 4; s++) {
    const m = new T.Matrix4().makeRotationY(s * PI / 2); const c = V(0, 0, PT).applyMatrix4(m), r = s * PI / 2;
    plate(wood, kaeru, [], .085, m.clone().multiply(at(0, 3.122, PT)), 1.05, .008);
    wood.lathe([[1e-3, .012], [.018, .012], [.022, .006], [.048, .010], [.052, 0]], 24, m.clone().multiply(at(0, 3.19, PT + .045, 0, 1, PI / 2)), { c: 1.1 });
    block(c.x, 3.318, c.z, .20, .16);
    for (const e of [-1, 1]) { const q = V(e * .78, 0, PT).applyMatrix4(m); beam([q.x, 3.12, q.z], [q.x, 3.36, q.z], .10, .10, { up: s % 2 ? X : Z }); block(q.x, 3.363, q.z, .165, .115); }
  }
  for (const s of [-1, 1]) { beam([-2.0, 3.555, s * PT], [2.0, 3.555, s * PT], .135, .155); beam([s * PT, 3.556, -2.0], [s * PT, 3.556, 2.0], .135, .155); }
  // 格天井
  for (let i = -5; i <= 5; i++) { const q = i * .262; beam([-PT, 3.50, q], [PT, 3.50, q], .042, .05); beam([q, 3.501, -PT], [q, 3.501, PT], .042, .05); }
  for (let i = -6; i < 6; i++) for (let j = -6; j < 6; j++) wood.geo(new T.BoxGeometry(.262, .012, .262), at((i + .5) * .262, 3.53, (j + .5) * .262, (i + j) % 2 ? PI / 2 : 0), lerp(.62, .86, rnd()));

  /* ── 鐘を吊る梁と金具 ── */
  beam([0, 2.665, -1.62], [0, 2.665, 1.62], .30, .32, { ch: .022, c: 1 });
  for (const s of [-1, 1]) {
    beam([0, 2.665, s * 1.62], [0, 2.665, s * 1.80], .22, .24, { ch: .02 });
    const z = s * .068; for (const [a, b] of [[[-.157, 2.665], [.157, 2.665]]]) { iron.beam(V(-.156, 2.498, z), V(.156, 2.498, z), .07, .014, { ch: .002, c: 1 }); for (const e of [-1, 1]) iron.beam(V(e * .157, 2.495, z), V(e * .157, 2.835, z), .07, .014, { up: X, ch: .002, c: 1 }); iron.beam(V(-.156, 2.832, z), V(.156, 2.832, z), .07, .014, { ch: .002, c: 1 }); for (const e of [-1, 1]) for (const y of [2.58, 2.75]) iron.geo(new T.SphereGeometry(.014, 12, 8), at(e * .163, y, z)); }
  }
  { const u = [], yb = 2.128; u.push(V(0, 2.50, -.068), V(0, 2.40, -.068), V(0, 2.28, -.068)); for (let i = 0; i <= 14; i++) { const a = PI + i / 14 * PI; u.push(V(0, yb + .062 + .068 * sin(a), .068 * cos(a))); } u.push(V(0, 2.28, .068), V(0, 2.40, .068), V(0, 2.50, .068)); iron.tube(u, .0155, { n: 14, up: X }); for (const s of [-1, 1]) iron.sweep(circle(.030, 6), line([V(0, 2.462, s * .068), V(0, 2.492, s * .068)], X)); }

  /* ── 屋根 ── d=軒先からの水平距離, t=隅までの距離 */
  const Lx = 2.78, Lz = 2.68, GX = 1.66, GW = 1.36, DS = Lx - GW;
  const lift = (t, d) => { const q = clamp(1 - t / 1.7); return .27 * q ** 2.4 * clamp(1.0 - d * .28); };
  const hT = d => 3.60 + .42 * d + .122 * d * d;
  // 面 f: 0:+z 1:-z 2:+x 3:-x / s=軒に沿う座標
  const half = f => f < 2 ? Lx : Lz, P = (f, s, d, o = 0) => { const y = hT(d) + lift(half(f) - abs(s), d) + o; return f === 0 ? V(s, y, Lz - d) : f === 1 ? V(-s, y, d - Lz) : f === 2 ? V(Lx - d, y, -s) : V(d - Lx, y, s); };
  const side = f => f === 0 ? V(1, 0, 0) : f === 1 ? V(-1, 0, 0) : f === 2 ? V(0, 0, -1) : V(0, 0, 1);
  const dMax = (f, s) => { const t = half(f) - abs(s); return f < 2 ? (abs(s) <= GX ? Lz : t) : min(DS, t); };
  const fr = (f, s, d0, d1, o0, o1) => { const a = P(f, s, d0, o0), b = P(f, s, d1, o1), z = b.clone().sub(a).normalize(), sl = P(f, s + .01, d0).sub(P(f, s - .01, d0)).normalize(), y = V().crossVectors(z, sl).normalize(); if (y.y < 0) y.negate(); const x = V().crossVectors(y, z); return [{ p: a, x, y }, { p: b, x: x.clone(), y: y.clone() }]; };
  const SP = .222, TL = .245, pr = .058, tc = () => { const a = lerp(.72, 1.1, rnd()); return [a, a, a * lerp(1, 1.05, rnd())]; };
  const maru = [...Array.from({ length: 9 }, (_, i) => [pr * cos(i / 8 * PI), pr * sin(i / 8 * PI)]), [-pr, -.02], [pr, -.02]].reverse().reverse();
  const pw = (SP + .03) / 2, pan = [...Array.from({ length: 8 }, (_, i) => { const a = lerp(-1, 1, i / 7); return [a * pw, -.030 * (1 - a * a) - .016]; }), ...Array.from({ length: 8 }, (_, i) => { const a = lerp(1, -1, i / 7); return [a * pw, -.030 * (1 - a * a)]; })];
  const tomoe = (r, a) => { if (r > .86) return .012; if (r > .78) return .004; let z = 0; for (let i = 0; i < 16; i++) { const b = i / 16 * 2 * PI, q = hypot(r * cos(a) - .68 * cos(b), r * sin(a) - .68 * sin(b)) / .062; if (q < 1) z = max(z, .009 * sqrt(1 - q * q)); } for (let k = 0; k < 3; k++) { let f = (a - k * 2 * PI / 3 + 4 * PI) % (2 * PI); if (f > 5.4) f -= 2 * PI; const u = clamp(f / 2.5), rc = .27 + .27 * u, w = .155 * (1 - u) ** .6, e = f < 0 ? hypot(f * .27, r - rc) : abs(r - rc); if (w > .004 && e < w && f < 2.5) z = max(z, .010 * sqrt(1 - (e / w) ** 2)); } return z; };
  for (let f = 0; f < 4; f++) {
    const n = Math.round(half(f) / SP);
    for (let i = -n; i < n; i++) { const s = (i + .5) * SP, D = dMax(f, s); if (D < .1) continue; for (let d = 0; d < D - .03; d += TL) { const e = min(D, d + TL + .03); tile.sweep(pan, fr(f, s, d, e, .020, 0), { c: tc(), smooth: false }); } }
    for (let i = -n; i <= n; i++) {
      const s = i * SP, D = dMax(f, s) - .02; if (D < .1) continue; const c0 = tc();
      for (let d = -.015; d < D - .03; d += TL) { const q = fr(f, s, d, min(D, d + TL + .015), .010, .004); q[1].s = .93; tile.sweep(maru, q, { smooth: true, caps: false, c: tc() }); }
      const q = fr(f, s, -.015, .2, .012, .006)[0], zf = V().crossVectors(q.x, q.y).negate();
      tile.grid(40, 11, (a, b) => { const r = max(b, 1e-3), an = a * 2 * PI; return { p: q.p.clone().addScaledVector(q.x, -cos(an) * r * .064).addScaledVector(q.y, sin(an) * r * .064).addScaledVector(zf, tomoe(r, an) + .004) }; }, c0, true);
      tile.sweep(circle(.064, 20), [{ ...q, p: q.p.clone().addScaledVector(zf, .016) }, { ...q, p: q.p.clone().addScaledVector(zf, -.03) }].reverse(), { smooth: true, caps: false, c: c0 });
    }
    // 野地・裏板（見上げ）
    const HS = half(f);
    wood.grid(48, 14, (a, b) => { const s = lerp(-HS, HS, a), D = dMax(f, clamp(s, -HS + .001, HS - .001)); return { p: P(f, s, clamp(b) * D, -.075), u: a * 5, v: b * 2 }; }, .45, true);
    // 茅負・裏甲・瓦座
    for (const [d, o, w, h, c] of [[.10, -.155, .10, .085, .95], [.055, -.095, .13, .035, 1.1], [.035, -.055, .10, .035, .75]]) { const p = Array.from({ length: 41 }, (_, i) => P(f, lerp(-HS + d, HS - d, i / 40), d, o)); wood.sweep(rect(w, h, .004), line(p, Y), { c }); }
    // 二軒の繁垂木（木口は胡粉塗り）
    const yR = (s, d, lo) => 3.60 + lift(HS - abs(s), min(d, 1.3)) + (lo ? -.292 + (d - .5) * .30 : -.205 + (d - .1) * .17), RP = .148, m = Math.floor((HS - .14) / RP), pt = (s, d, lo) => { const q = P(f, s, d); q.y = yR(s, d, lo); return q; };
    for (let i = -m; i <= m; i++) {
      const s = i * RP, t = HS - abs(s); for (const [lo, d0, d1, w, h] of [[0, .13, .92, .052, .062], [1, .56, 1.62, .058, .072]]) { const e = min(d1, t); if (e - d0 < .08) continue; const a = pt(s, d0, lo), b = pt(s, e, lo); wood.beam(a, b, w, h, { ch: .003 }); const z = b.clone().sub(a).normalize(); white.beam(a.clone().addScaledVector(z, -.003), a.clone().addScaledVector(z, .002), w - .006, h - .006, { ch: .002, c: 1 }); }
    }
    { const p = Array.from({ length: 41 }, (_, i) => { const s = lerp(-HS + .56, HS - .56, i / 40), q = P(f, s, .60); q.y = yR(s, .60, 1) + .058; return q; }); wood.sweep(rect(.085, .045, .004), line(p, Y), { c: 1.05 }); }   // 木負
    wood.grid(48, 8, (a, b) => { const s = lerp(-HS, HS, a), d = min(lerp(.10, 1.5, clamp(b)), max(.1, HS - abs(s))), q = P(f, s, d); q.y = yR(s, d, d > .58) + (d > .58 ? .040 : .034); return { p: q, u: a * 5, v: b }; }, .62, true);
  }
  // 隅木
  for (const [sx, sz] of S4) { const q = (d, y) => V(sx * (Lx - d), y, sz * (Lz - d)); beam(q(.02, 3.60 + .27 - .235).toArray(), q(1.35, 3.60).toArray(), .10, .14, { c: 1 }); beam(q(.50, 3.60 + .10 - .32).toArray(), q(1.35, 3.50).toArray(), .115, .13, { c: .95 }); white.beam(q(.017, 3.634), q(.022, 3.634), .092, .132, { c: 1 }); 
    iron.lathe([[1e-3, .03], [.012, .03], [.02, .02], [.026, 0], [.05, -.10], [.062, -.135], [.066, -.15], [.055, -.148], [.03, -.06]], 24, at(sx * (Lx - .07), 3.50, sz * (Lz - .07))); iron.tube([V(sx * (Lx - .07), 3.57, sz * (Lz - .07)), V(sx * (Lx - .07), 3.29, sz * (Lz - .07))], .004, { n: 6, up: X }); iron.geo(new T.BoxGeometry(.05, .06, .003), at(sx * (Lx - .07), 3.27, sz * (Lz - .07), PI / 5)); }   // 風鐸

  // 棟（熨斗瓦を積み、冠瓦をのせる）
  const noshi = (w, n, h) => { const L = [], R = []; for (let i = 0; i < n; i++) { const q = w / 2 * (1 - .10 * i / n), y = i * h; R.push([q, y], [q, y + h * .62], [q - .014, y + h * .66], [q - .014, y + h]); } R.forEach(p => L.unshift([-p[0], p[1]])); const top = n * h, r = w * .30; const cap = Array.from({ length: 9 }, (_, i) => [r * cos(i / 8 * PI), top + .012 + r * sin(i / 8 * PI)]); return [...R, [r, top], ...cap, [-r, top], ...L]; };
  const oni = sculpt(window.SCULPT.oni, ao => { const v = lerp(.25, 1.1, ao); return [v, v, v]; });
  const oniS = sculpt(window.SCULPT.oniS, ao => { const v = lerp(.25, 1.1, ao); return [v, v, v]; });
  const ridge = (p, w, n, h) => tile.sweep(noshi(w, n, h), line(p, Y), { c: .92 });
  { const yr = hT(Lz) - .03, p = Array.from({ length: 25 }, (_, i) => { const x = lerp(-GX - .02, GX + .02, i / 24); return V(x, yr + .075 * abs(x / GX) ** 3, 0); }); ridge(p, .27, 6, .042);
    for (const s of [-1, 1]) { tile.geo(oni, at(s * (GX + .05), yr + .26, 0, s * PI / 2, 1.05)); tile.tube([V(s * (GX - .1), yr + .40, 0), V(s * (GX + .08), yr + .415, 0), V(s * (GX + .24), yr + .47, 0)], .058, { n: 18, up: Z }); } }
  for (const s of [-1, 1]) for (const f of [0, 1]) {
    const sg = f ? -1 : 1, x0 = s * (GX - .20), p = Array.from({ length: 16 }, (_, i) => P(f, sg * x0, lerp(1.12, Lz - .08, i / 15), .03)); ridge(p, .19, 4, .034);
    const a = p[0]; tile.geo(oniS, at(a.x, a.y + .13, a.z + sg * .03, f ? PI : 0, .60));
    // 螻羽（けらば）の掛瓦
    const kp = Array.from({ length: 14 }, (_, i) => P(f, sg * s * (GX - .03), lerp(1.10, Lz - .05, i / 13), .02)); tile.sweep(circle(.05, 12), line(kp, Y), { smooth: true, c: .95 });
    // 隅棟
    const hp = (d, o) => V(s * (Lx - d), hT(d) + lift(d, d) + o, sg * (Lz - d)), h1 = Array.from({ length: 12 }, (_, i) => hp(lerp(.52, 1.20, i / 11), .03)), h2 = Array.from({ length: 10 }, (_, i) => hp(lerp(.10, .56, i / 9), .03));
    ridge(h1, .18, 4, .034); ridge(h2, .16, 2, .034); const ry = Math.atan2(s, sg);
    let q = hp(.50, .03); tile.geo(oniS, at(q.x, q.y + .125, q.z, ry, .56)); q = hp(.085, .03); tile.geo(oniS, at(q.x, q.y + .085, q.z, ry, .42)); tile.tube([hp(.16, .16), hp(.02, .175), hp(-.07, .215)], .038, { n: 14, up: V(sg, 0, -s) });
    // 破風板
    const bp = Array.from({ length: 22 }, (_, i) => { const d = lerp(1.02, Lz, i / 21); return V(s * (GX - .01), hT(d) - .20, sg * (Lz - d)); }), bf = line(bp, Y).map((q, i) => ({ ...q, x: V(s * 1, 0, 0), y: V(0, 1, 0), sy: 1 + .25 * (1 - i / 21) })); if (s * sg > 0) bf.reverse();
    const orient = V().crossVectors(bf[0].x, bf[0].y).dot(bf[1].p.clone().sub(bf[0].p)) < 0 ? bf.slice().reverse() : bf;
    wood.sweep(rect(.05, .20, .004), orient, { c: 1.15 }); const of2 = orient.map(q => ({ ...q, p: q.p.clone().add(V(s * .012, .085, 0)) })); wood.sweep(rect(.062, .035, .003), of2, { c: .9 });
  }
  // 妻壁: 木連格子と懸魚
  const geg = (() => { const h = curve([[0, .14], [.05, .13, .085, .085], [.16, .10, .20, .045], [.225, -.005, .18, -.03], [.145, -.045, .135, -.015], [.15, -.085, .10, -.105], [.075, -.115, .06, -.095], [.07, -.16, 0, -.215]], 8); return [...h, ...h.slice(1, -1).reverse().map(p => [-p[0], p[1]])].reverse(); })();
  for (const s of [-1, 1]) {
    const m = (x, y, z) => V(s * x, y, z), y0 = hT(DS) + .02, top = z => hT(Lz - abs(z)) - .10, zw = Lz - DS + .02;
    const o = wood.nv; for (let i = 0; i <= 30; i++) { const z = lerp(-zw, zw, i / 30); wood.v(m(GW, y0 - .15, z), V(s, 0, 0), z, 0, .42); wood.v(m(GW, max(y0 - .15, top(z)), z), V(s, 0, 0), z, 1, .42); } for (let i = 0; i < 30; i++) { const k = o + i * 2; s > 0 ? wood.i.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) : wood.i.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    for (let i = -11; i <= 11; i++) { const z = i * .10, t = top(z); if (t - y0 > .05) wood.beam(m(GW + .035, y0, z), m(GW + .035, t, z), .034, .034, { up: Z }); }
    for (let i = 0; i < 9; i++) { const y = y0 + .06 + i * .10; let z = 0; while (z < zw && top(z) > y + .02) z += .01; if (z > .1) wood.beam(m(GW + .022, y, -z), m(GW + .022, y, z), .030, .030); }
    wood.beam(m(GW + .05, y0 + .02, -zw), m(GW + .05, y0 + .02, zw), .10, .11, { c: 1.1 }); wood.beam(m(GW + .05, y0 + .1, 0), m(GW + .05, top(0), 0), .11, .11, { up: Z, c: 1.05 });
    for (const [z, y, k] of [[0, top(0) - .16, 1.08], [.80, top(.80) - .10, .62], [-.80, top(.80) - .10, .62]]) { plate(wood, geg, [], .045, at(s * (GX + .025), y, z, s * PI / 2, k), 1.2, .007); const f = at(s * (GX + .05), y + .03 * k, z, 0, k).multiply(at(0, 0, 0, 0, 1, 0, -s * PI / 2)); iron.lathe([[.036, 0], [.033, .008], [.016, .012], [.013, .026], [1e-3, .03]], 6, f); }
    wood.beam(m(GW - .1, hT(Lz) - .19, 0), m(GX + .02, hT(Lz) - .19, 0), .14, .16, { c: 1 });
  }

  /* ── 撞木 ── */
  const RY = 2.565, LH = 1.125, RL = RY - .06 - LH, hx = [.98, 1.86];
  for (const s of [-1, 1]) beam([.12, RY, s * .215], [2.36, RY, s * .215], .085, .115, { c: 1 });
  for (const x of hx) beam([x, RY + .075, -.33], [x, RY + .075, .33], .085, .075);
  const swing = new T.Group(); swing.name = '撞木'; const log = new T.Group(); log.name = '撞木・丸太'; const lw = new Acc(), le = new Acc(), lr = new Acc();
  { const x0 = .655, x1 = 2.20, r = .094, n = 48, seg = 90, bark = (a, b) => { const u = noise(a * 90, b * 5, 90), v = noise(a * 34 + 9, b * 13, 34); return r * (1 - .035 * smooth(.80, 1, 1 - abs(b - .5) * 0)) + .006 * (u - .5) + .008 * (v - .5); };
    lw.grid(n * 2, seg, (a, b) => { const an = a * 2 * PI, q = clamp(b), edge = min(q, 1 - q) * (x1 - x0), rr = bark(((a % 1) + 1) % 1, q) - .020 * (1 - smooth(0, .03, edge)); return { p: V(lerp(x0, x1, b), LH + rr * sin(an), rr * cos(an)), u: b * 2.2, v: a }; }, .95, true);
    for (const [x, s] of [[x0, -1], [x1, 1]]) le.grid(48, 14, (a, b) => { const an = a * 2 * PI, q = max(b, 1e-3); return { p: V(x + s * (.004 * sin(q * 60) + .012 * (1 - q * q)), LH + q * .074 * sin(an), q * .074 * cos(an)), n: V(s, 0, 0), u: .5 + q * .5 * cos(an), v: .5 + q * .5 * sin(an) }; }, 1, s < 0);
    for (const [a, k] of [[hx[0] - .055, 8], [hx[1] - .055, 8], [.735, 5]]) { const p = Array.from({ length: k * 28 + 1 }, (_, i) => { const an = i / 28 * 2 * PI; const e = min(i, k * 28 - i) / 9, q = r + .007 - .022 * (1 - min(1, e)); return V(a + i / 28 * .0145, LH + q * sin(an), q * cos(an)); }); lr.tube(p, .0078, { n: 7, up: X, uv: 6 }); }
    const tail = Array.from({ length: 30 }, (_, i) => { const t = i / 29; return V(2.10 + .02 * sin(t * 5), LH - r - .005 - t * .72, .015 * sin(t * 7)); }); lr.tube(tail, .013, { n: 9, up: X, uv: 6 }); const e = tail[29]; lr.lathe([[1e-3, .03], [.024, .02], [.028, 0], [.020, -.02], [.026, -.05], [.034, -.13], [.028, -.17], [1e-3, -.172]].reverse(), 16, at(e.x, e.y, e.z)); lr.tube(Array.from({ length: 57 }, (_, i) => { const an = i / 14 * PI * .5; return V(2.10 + (i / 56 - .5) * .035, LH + (r + .012) * sin(an), (r + .012) * cos(an)); }), .011, { n: 7, up: X, uv: 6 }); }
  const mkLog = [lw.build(M.shuro), le.build(M.koguchi), lr.build(M.rope)]; mkLog[0].name = '丸太'; mkLog[1].name = '木口'; mkLog[2].name = '巻縄'; log.add(...mkLog);
  const hang = hx.map(x => { const g = new T.Group(); g.position.set(x, RY - .06, 0); const a = new Acc(); for (const s of [-1, 1]) a.tube(Array.from({ length: 12 }, (_, i) => V(0, lerp(.055, -RL + .03, i / 11), s * lerp(.215, .088, i / 11))), .0115, { n: 9, up: X, uv: 6 }); const m = a.build(M.rope); m.name = '吊り縄'; g.add(m); g.name = '吊り縄'; for (const s of [-1, 1]) { const p = Array.from({ length: 65 }, (_, i) => { const an = i / 16 * 2 * PI; return V(x + (i / 64 - .5) * .05, RY + .068 * Math.sign(sin(an)) * min(1, abs(sin(an)) * 1.5), s * .215 + .053 * Math.sign(cos(an)) * min(1, abs(cos(an)) * 1.5)); }); rope.tube(p, .0095, { n: 6, up: X, uv: 6 }); } return g; });
  swing.add(log, ...hang);

  // 注連縄・紙垂（除夜の設え）
  { const z = off(2.62) + .17, p = Array.from({ length: 61 }, (_, i) => { const t = i / 60 * 2 - 1; return V(t * 1.50, 2.60 - .13 * (1 - t * t) + .02, z); }); const tw = t => .5 + .5 * (1 - (2 * t - 1) ** 2) ** .8;
    for (let k = 0; k < 3; k++) rope.tube(p.map((q, i) => { const t = i / 60, a = i * .62 + k * 2 * PI / 3, r = .020 * tw(t); return q.clone().add(V(0, r * sin(a), r * cos(a))); }), .024, { n: 9, up: Z, taper: tw, uv: 5 });
    for (const x of [-.93, -.31, .31, .93]) { const t = x / 1.5, y = 2.60 - .13 * (1 - t * t) - .02; let px = x, py = y; for (let i = 0; i < 4; i++) { const g = new T.BoxGeometry(.075, .115, .0015); white.geo(g, at(px, py - .055, z + .012 + i * .004, 0, 1, .10, i % 2 ? .22 : -.22), 1.15); px += .034; py -= .082; } } }

  const parts = [['木部', wood, M.wood], ['胡粉', white, M.white], ['瓦', tile, M.tile], ['石', rock, M.stone], ['金具', iron, M.iron], ['縄', rope, M.rope]];
  for (const [n, a, m] of parts) { const o = a.build(m); o.name = n; G.add(o); }
  G.add(swing); G.userData = { swing, log, hang, RL, GY, hx };
  return G;
};
