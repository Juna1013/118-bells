// 素材、夜空、雪の境内、石灯籠、置き行灯、杉木立、本堂の遠景
window.buildMaterials = (K) => {
  const { T, canvas, tex, fbm, noise, clamp, lerp, normalCanvas, smooth } = K;
  const make = (n, f, k, o = {}) => { const h = new Float32Array(n * n), c = canvas(n, n), g = c.getContext('2d'), im = g.createImageData(n, n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const [z, v, tint = 0] = f(i / n, j / n), q = j * n + i; h[q] = z; const a = clamp(v) * 255; im.data[q * 4] = a * (1 + tint * .12); im.data[q * 4 + 1] = a; im.data[q * 4 + 2] = a * (1 - tint * .16); im.data[q * 4 + 3] = 255; } g.putImageData(im, 0, 0); return { map: tex(c, { srgb: true, ...o }), normalMap: tex(normalCanvas(h, n, n, k), o) }; };
  const per = (f, u, v) => { const w = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 0 + 1); return f(u, v) * w; };
  // 木目: u=長手
  const wood = make(512, (u, v) => { const w = v * 44 + 1.8 * noise(u * 3, v * 5, 3), r = Math.abs((w % 1) - .5) * 2, fib = noise(u * 10, v * 230, 10), cr = smooth(.80, .86, noise(u * 4 + .5, v * 128 + 7, 4)); return [r * .14 + fib * .42 - cr * .30, .70 + r * .05 + fib * .20 - cr * .10, .4]; }, 1.0);
  const rock = make(512, (u, v) => { const a = per((x, y) => fbm(x * 8, y * 8, 8, 5), u, v), b = noise(u * 160, v * 160, 160); return [a * 1.4 + b * .45, .52 + a * .42 + (b - .5) * .30, .1]; }, 2.2);
  const straw = make(256, (u, v) => { const s = ((u * 6 + v * 3) % 1 + 1) % 1, a = Math.sin(s * Math.PI), f = noise(u * 40, v * 60, 40); return [a * 2 + f * .5, .45 + a * .35 + f * .25, 1]; }, 1.8);
  const bark = make(512, (u, v) => { const f = noise(u * 9, v * 120, 9), g = fbm(u * 26, v * 26, 26, 3); return [f * .9 + g * .9, .42 + f * .36 + g * .22, .35]; }, 2.4);
  const koguchi = make(256, (u, v) => { const x = u - .5, y = v - .5, r = Math.hypot(x, y) * 2, a = Math.atan2(y, x), dots = noise(u * 64, v * 64), cr = smooth(.86, .93, noise(a * 3 + 20, 3)) * smooth(.1, .5, r); return [dots * .8 - cr, .52 + dots * .4 - cr * .4 - r * .12, .9]; }, 2);
  const std = (name, o) => new T.MeshStandardMaterial({ name, vertexColors: true, roughness: .8, metalness: 0, ...o });
  const M = {
    wood: std('欅', { color: 0x6f6156, ...wood, roughness: .74, side: T.DoubleSide }), white: std('胡粉', { color: 0xe6e0d2, roughness: .9 }),
    tile: std('いぶし瓦', { color: 0x5c646e, roughness: .40, metalness: .30, side: T.DoubleSide }), stone: std('御影石', { color: 0x9b9a96, ...rock, roughness: .92 }),
    iron: std('鍛鉄', { color: 0x35322f, roughness: .52, metalness: .85 }), rope: std('麻縄', { color: 0xbfae8c, ...straw, roughness: .95 }),
    shuro: std('棕櫚', { color: 0x85705a, ...bark, roughness: .95, side: T.DoubleSide }), koguchi: std('木口', { color: 0xb18c60, ...koguchi, roughness: .95, side: T.DoubleSide }),
  };
  // 上向き面に雪を積もらせる
  const snowU = { uSnow: { value: 1 } };
  M.snowU = snowU;
  M.snowy = (m, th, amt) => { m.customProgramCacheKey = () => `snow${th}/${amt}`; m.onBeforeCompile = s => { s.uniforms.uSnow = snowU.uSnow;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSW; varying vec3 vSN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSW=(modelMatrix*vec4(position,1.)).xyz; vSN=normalize(mat3(modelMatrix)*normal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uSnow; varying vec3 vSW; varying vec3 vSN; float sH(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5453);}
      float sN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(sH(i),sH(i+vec3(1,0,0)),f.x),mix(sH(i+vec3(0,1,0)),sH(i+vec3(1,1,0)),f.x),f.y),mix(mix(sH(i+vec3(0,0,1)),sH(i+vec3(1,0,1)),f.x),mix(sH(i+vec3(0,1,1)),sH(i+vec3(1,1,1)),f.x),f.y),f.z);} float snowK;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      { float k=sN(vSW*1.7)*.55+sN(vSW*5.3)*.3+sN(vSW*19.)*.15; vec3 nn=normalize(vSN); snowK=uSnow*${amt.toFixed(2)}*smoothstep(${th.toFixed(2)},${(th + .22).toFixed(2)},nn.y+(k-.5)*.75); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.85,.93),snowK); roughnessFactor=mix(roughnessFactor,.95,snowK); }`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-snowK;');
  }; return m; };
  M.snowy(M.tile, .80, .92); return M;
};

window.buildGarden = (K, M) => {
  const { T, V, lerp, clamp, smooth, rnd, noise, fbm, Acc, at, stone, line, circle, rect, canvas, tex } = K, { PI, sin, cos, hypot, max, min, abs, sqrt, exp } = Math, TAU = PI * 2, GY = -.95;
  const G = new T.Group(); G.name = '境内';
  // 夜空
  const sky = new T.Mesh(new T.SphereGeometry(180, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { dawn: { value: 0 } }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float dawn; varying vec3 d; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(vec3(.052,.058,.115),vec3(.008,.012,.036),pow(y,.45)); c+=vec3(.075,.040,.045)*exp(-y*9.);
      vec2 q=vec2(atan(v.z,v.x)*3.,y*7.); float cl=n(q*1.3)*.5+n(q*3.1+7.)*.3+n(q*7.+3.)*.2; c=mix(c,vec3(.045,.050,.085),smoothstep(.45,.85,cl)*.7*(1.-y*.6));
      vec2 g=vec2(atan(v.z,v.x)/6.28318*420.,asin(clamp(v.y,-1.,1.))/3.14159*210.); vec2 id=floor(g),f=fract(g)-.5; float r=h(id); float s=step(.986,r)*smoothstep(.26,.0,length(f-vec2(h(id+3.)-.5,h(id+9.)-.5)*.5))*(.3+2.2*pow(h(id+5.),5.)); c+=s*vec3(.85,.92,1.)*smoothstep(.06,.4,y)*(1.-smoothstep(.45,.8,cl));
      if(dawn>0.){ float az=distance(normalize(v.xz+1e-5),normalize(vec2(-.42,-1.))); vec3 m=mix(vec3(.95,.46,.20),vec3(.20,.34,.66),smoothstep(0.,.42,y)); m=mix(m,vec3(.42,.36,.52),smoothstep(.4,1.8,az)*.6*(1.-y)); float a=distance(v,normalize(vec3(-.42,.115,-1.))); m+=vec3(1.,.55,.22)*(.9*exp(-a*7.)+.35*exp(-a*2.2))+vec3(6.,4.6,2.8)*smoothstep(.040,.034,a); m+=vec3(.5,.28,.2)*smoothstep(.5,.9,cl)*exp(-y*3.); c=mix(c,m,dawn); }
      gl_FragColor=vec4(c,1.); 
      #include <colorspace_fragment>
    }` })); sky.name = '夜空'; G.add(sky);

  // 雪の地面
  const pathW = 1.15, gh = (x, z) => { const r = hypot(x, z); let h = GY + (fbm(x * .22 + 20, z * .22 + 20, 0, 4) - .5) * .55 * smooth(3, 12, r) + (noise(x * 2.1 + 9, z * 2.1) - .5) * .05; h += .13 * smooth(3.4, 2.5, max(abs(x), abs(z))); const p = smooth(pathW + .5, pathW, abs(x)) * smooth(2.5, 3.2, z); h = lerp(h, GY - .035, p); h += .10 * p * 0; h += .10 * Math.exp(-(((abs(x) - pathW - .42) / .25) ** 2)) * smooth(3.6, 4.6, z); return h + smooth(16, 60, r) * 2.2; };
  const gr = new Acc(); gr.grid(150, 150, (a, b) => { const w = q => { const t = q * 2 - 1; return Math.sign(t) * (abs(t) * 9 + 71 * abs(t) ** 4); }; const x = w(a), z = w(b); return { p: V(x, gh(x, z), z), u: x * .5, v: z * .5 }; }, 1, true);
  const snowM = new T.MeshStandardMaterial({ name: '雪', color: 0xb9c0cf, roughness: .92, normalMap: M.stone.normalMap, normalScale: new T.Vector2(.35, .35), vertexColors: true });
  const gm = gr.build(snowM); gm.name = '雪面'; gm.castShadow = false; G.add(gm);
  const pv = new Acc(); for (let j = 0; j < 20; j++) { let x = -pathW; while (x < pathW - .05) { let w = lerp(.42, .78, rnd()); if (pathW - x - w < .3) w = pathW - x; pv.geo(stone(w - .025, .12, .56, .025, .02), at(x + w / 2, GY - .04 + rnd() * .012, 4.75 + j * .585), lerp(.6, .95, rnd())); x += w; } }

  // 石灯籠（春日型・六角）
  const st = new Acc(), glow = new Acc(), lights = [];
  const toro = (x, z, s, ry) => { const y = gh(x, z) - .05, m = at(x, y, z, ry, s), L = (p, n = 6, flat = true, c = .95) => st.lathe(p, n, m, { flat, c });
    L([[1e-3, .0], [.40, .0], [.40, .13], [.37, .16], [.33, .17], [1e-3, .17]]); L([[.30, .17], [.31, .20], [.27, .25], [.20, .28], [.185, .30]], 24, false);
    L([[.150, .29], [.146, .55], [.150, .56], [.172, .575], [.176, .60], [.172, .625], [.150, .64], [.143, .65], [.143, .95], [.170, .97], [.170, 1.0], [.15, 1.02], [.15, 1.05]], 32, false);
    L([[.15, 1.04], [.22, 1.08], [.34, 1.15], [.36, 1.17], [.36, 1.24], [.33, 1.265], [1e-3, 1.27]]);
    for (let i = 0; i < 6; i++) { const a = (i + 0) * PI / 3, r = .235; st.geo(new T.BoxGeometry(.055, .32, .055), m.clone().multiply(at(sin(a) * r, 1.42, cos(a) * r, a)), .9); const b = a + PI / 6; for (const [yy, hh] of [[1.29, .07], [1.555, .06]]) st.geo(new T.BoxGeometry(.24, hh, .05), m.clone().multiply(at(sin(b) * .203, yy, cos(b) * .203, b)), .9); if (i % 3) for (const o of [-.055, 0, .055]) st.geo(new T.BoxGeometry(.012, .22, .02), m.clone().multiply(at(sin(b) * .203 + cos(b) * o, 1.42, cos(b) * .203 - sin(b) * o, b)), .7); }
    glow.lathe([[.165, 1.275], [.165, 1.57]], 6, m, { flat: true });
    L([[1e-3, 1.575], [.30, 1.575], [.47, 1.60], [.475, 1.645], [.36, 1.70], [.22, 1.79], [.13, 1.90], [.115, 1.93]]);
    for (let i = 0; i < 6; i++) { const a = i * PI / 3, P = Array.from({ length: 14 }, (_, k) => { const t = k / 13, w = t * 4.6, r = .055 * (1 - t * .55); return V(.445 + .035 + r * sin(w) * .8, 1.665 + .02 + .055 - r * cos(w), 0).applyAxisAngle(V(0, 1, 0), a - PI / 2).applyMatrix4(m); }); st.tube(P, .026 * s, { n: 8, c: .95 }); }
    L([[.11, 1.92], [.16, 1.95], [.17, 1.975], [.10, 2.0], [.085, 2.02], [.13, 2.07], [.142, 2.12], [.12, 2.17], [.06, 2.215], [.018, 2.25], [1e-3, 2.27]], 24, false);
    lights.push(V(0, 1.42, 0).applyMatrix4(m)); };
  toro(-3.05, 5.7, 1, .2); toro(3.05, 5.7, 1, -.1); toro(5.4, 1.6, .92, .3); toro(-3.6, 11.5, 1, .1); toro(-5.2, .8, .92, .4);

  // 祭りの置き行灯: 黒い木枠の中に、梅・雪輪・霞・梵鐘と、原子の軌道をまとう梅を描いた赤い和紙の筒。下から照らす
  const fr = new Acc(), pa = new Acc(), hi = new Acc(), pc = canvas(1536, 1728), g = pc.getContext('2d');
  { const W = 1536, H = 1728;
    const gd = g.createLinearGradient(0, 0, 0, H); for (const [t, c] of [[0, '#c4142a'], [.35, '#d81a30'], [.7, '#ea2437'], [1, '#ff4048']]) gd.addColorStop(t, c); g.fillStyle = gd; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { const x = rnd() * W, y = rnd() * H, q = rnd() * TAU, l = 6 + rnd() * 26; g.strokeStyle = i % 2 ? 'rgba(255,190,170,.07)' : 'rgba(70,0,10,.09)'; g.lineWidth = 1 + rnd() * 1.4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + cos(q) * l * .5 + 4, y + sin(q) * l * .5, x + cos(q) * l, y + sin(q) * l); g.stroke(); }
    const wrap = (x, y, f) => { for (const ox of [-W, 0, W]) if (abs(x + ox - W / 2) < W / 2 + 260) { g.save(); g.translate(x + ox, y); f(); g.restore(); } };
    // 霞: 金の横雲を段違いに重ねる
    const kasumi = (x, y, k) => wrap(x, y, () => { g.fillStyle = 'rgba(240,184,92,.62)'; for (const [dx, dy, w] of [[-150, 0, 300], [-60, 26, 270], [-190, 52, 250], [-20, -26, 150]]) { g.beginPath(); g.roundRect(dx * k, dy * k, w * k, 17 * k, 8.5 * k); g.fill(); } });
    [[230, 250, 1], [1000, 420, 1.1], [420, 780, 1.05], [1330, 900, 1], [860, 1130, 1.1], [130, 1290, 1]].forEach(q => kasumi(...q));
    // 雪輪: 六つのくぼみのある輪
    const yukiwa = (x, y, r, q) => wrap(x, y, () => { g.rotate(q); g.beginPath(); for (let i = 0; i <= 180; i++) { const t = i / 180 * TAU, k = r * (1 - .20 * exp(-((((t * 6 / TAU) % 1) - .5) ** 2) * 90)); g.lineTo(sin(t) * k, -cos(t) * k); } g.closePath(); g.fillStyle = 'rgba(255,236,216,.20)'; g.fill(); g.strokeStyle = '#ffe9cf'; g.lineWidth = 5; g.stroke(); });
    [[600, 200, 74, .2], [1290, 610, 88, .5], [180, 610, 58, .1], [740, 930, 80, .7], [1130, 1290, 66, .3], [420, 1080, 50, .4]].forEach(q => yukiwa(...q));
    // 梵鐘: 小さな金の鐘
    const kane = (x, y, k, q) => wrap(x, y, () => { g.rotate(q); g.scale(k, k); g.lineJoin = 'round'; g.strokeStyle = '#4a1408'; g.lineWidth = 3; g.fillStyle = '#f2c063'; g.beginPath(); g.arc(0, -47, 9, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(-24, -28); g.quadraticCurveTo(-20, -41, 0, -42); g.quadraticCurveTo(20, -41, 24, -28); g.lineTo(31, 34); g.lineTo(34, 42); g.lineTo(-34, 42); g.lineTo(-31, 34); g.closePath(); g.fill(); g.stroke(); g.lineWidth = 2.2; for (const h of [-20, 8, 16, 34]) { const w = 24 + (h + 28) * .115; g.beginPath(); g.moveTo(-w, h); g.lineTo(w, h); g.stroke(); } g.beginPath(); g.moveTo(-3, -20); g.lineTo(-3, 8); g.moveTo(3, -20); g.lineTo(3, 8); g.stroke(); g.fillStyle = '#4a1408'; for (const u of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(u * (9 + i * 6), -14 + j * 8, 1.7, 0, TAU); g.fill(); } g.beginPath(); g.arc(0, 25, 5, 0, TAU); g.fill(); });
    // 梅の枝: 節ごとに折れながら筒を巻いて昇る
    const buds = [], limb = (P, w0, w1) => { for (const ox of [-W, 0, W]) { g.fillStyle = '#24100d'; g.beginPath(); const n = P.length - 1, L = P.map(([x, y], i) => { const A = P[max(0, i - 1)], B = P[min(n, i + 1)], l = hypot(B[0] - A[0], B[1] - A[1]), w = lerp(w0, w1, i / n) / 2 * (i % 2 ? 1.18 : 1); return [x + ox, y, -(B[1] - A[1]) / l * w, (B[0] - A[0]) / l * w]; }); L.forEach(q => g.lineTo(q[0] + q[2], q[1] + q[3])); L.reverse().forEach(q => g.lineTo(q[0] - q[2], q[1] - q[3])); g.closePath(); g.fill(); g.strokeStyle = 'rgba(240,184,92,.55)'; g.lineWidth = 2; g.beginPath(); L.forEach(q => g.lineTo(q[0] + q[2] * .5, q[1] + q[3] * .5)); g.stroke(); } };
    const ume = (x, y, r, q, c = '#fff3e4') => wrap(x, y, () => { g.rotate(q); g.lineWidth = max(2, r * .05); for (let i = 0; i < 5; i++) { const t = i * TAU / 5; g.beginPath(); g.arc(sin(t) * r * .56, -cos(t) * r * .56, r * .45, 0, TAU); g.fillStyle = c; g.fill(); g.strokeStyle = '#b8202c'; g.stroke(); } g.fillStyle = c; g.beginPath(); g.arc(0, 0, r * .5, 0, TAU); g.fill(); g.strokeStyle = g.fillStyle = '#d99a2e'; for (let i = 0; i < 15; i++) { const t = i * TAU / 15, k = r * (i % 2 ? .40 : .54); g.beginPath(); g.moveTo(0, 0); g.lineTo(sin(t) * k, -cos(t) * k); g.stroke(); g.beginPath(); g.arc(sin(t) * k, -cos(t) * k, r * .05, 0, TAU); g.fill(); } g.fillStyle = '#b8202c'; g.beginPath(); g.arc(0, 0, r * .12, 0, TAU); g.fill(); });
    // 軌道梅: 花を原子に見立て、電子の軌道をまとわせる
    const kido = (x, y, r, q) => { wrap(x, y, () => { g.rotate(q); g.strokeStyle = '#ffdf9a'; g.fillStyle = '#ffeec4'; g.lineWidth = 3.4; for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * PI / 3); g.beginPath(); g.ellipse(0, 0, r * 1.75, r * .62, 0, 0, TAU); g.stroke(); const t = .5 + i * 2.1; g.beginPath(); g.arc(cos(t) * r * 1.75, sin(t) * r * .62, r * .12, 0, TAU); g.fill(); g.restore(); } }); ume(x, y, r * .72, q); };
    for (const [X, Y, f] of [[60, 1640, 1], [830, 1560, 1]]) { const Q = [[0, 0], [70, -150], [40, -290], [150, -420], [260, -500], [250, -650], [370, -770], [350, -910], [480, -1010], [560, -1150], [545, -1290]].map(([x, y]) => [X + x * f, Y + y]); limb([[X - 90 * f, Y + 210], ...Q], 38, 7);
      for (const [i, P] of [[2, [[-90, -90], [-110, -190], [-190, -260]]], [4, [[110, -40], [190, -130], [300, -150]]], [5, [[-100, -70], [-130, -180]]], [6, [[110, 10], [200, -70]]], [7, [[-110, -90], [-120, -190], [-200, -250]]], [9, [[90, -30], [170, -110]]]]) { const [x, y] = Q[i], T = [[x, y], ...P.map(([a, b]) => [x + a, y + b])]; limb(T, 15, 4); T.slice(1).forEach((t, j) => buds.push([...t, j === T.length - 2])); } Q.slice(1).forEach((t, i) => i % 2 || buds.push([...t, false])); }
    buds.forEach(([x, y, tip], i) => { if (y > 110) tip && i % 3 ? wrap(x, y, () => { g.fillStyle = '#fff3e4'; g.strokeStyle = '#b8202c'; g.lineWidth = 2.5; for (const [u, v, r] of [[0, 0, 17], [20, 24, 12]]) { g.beginPath(); g.arc(u, v, r, 0, TAU); g.fill(); g.stroke(); } }) : ume(x + 10, y - 8, 40 + (i * 17) % 24, i * 1.3, i % 4 === 1 ? '#ffc9bd' : '#fff3e4'); });
    [[420, 560, 78, .3], [1190, 330, 72, .8], [1210, 1010, 80, .1], [560, 1330, 74, .6]].forEach(q => kido(...q));
    [[880, 700, 1.35, .10], [90, 980, 1.3, -.12], [330, 330, 1.1, .14], [900, 230, 1.15, -.10], [1440, 1180, 1.3, .10], [640, 1120, 1.05, -.1]].forEach(q => kane(...q));
    g.fillStyle = '#f1ddca'; g.fillRect(0, 0, W, 62);
    const lo = g.createLinearGradient(0, H * .70, 0, H); lo.addColorStop(0, 'rgba(255,120,110,0)'); lo.addColorStop(.6, 'rgba(255,150,135,.34)'); lo.addColorStop(.88, 'rgba(255,196,170,.62)'); lo.addColorStop(1, 'rgba(255,232,208,.94)'); g.fillStyle = lo; g.fillRect(0, H * .70, W, H * .3);
    g.fillStyle = 'rgba(90,0,12,.35)'; g.fillRect(0, 0, 5, H); }
  const pt = tex(pc, { srgb: true }), paper = new T.MeshStandardMaterial({ name: '行灯の和紙', map: pt, emissiveMap: pt, emissive: 0xffffff, emissiveIntensity: 1.05, roughness: 1, color: 0x2a2422, side: T.DoubleSide });
  paper.onBeforeCompile = o => { o.fragmentShader = o.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance*=1.+3.2*pow(1.-vEmissiveMapUv.y,7.);'); };   // 灯りに近い裾ほど明るい
  for (const s of [-1, 1]) { const x = s * 1.70, z = 3.02, y = gh(x, z) - .03, m = at(x, y, z, -s * .34), A = .215, H = 1.30, P = .052, U = V(0, 0, 1), q = (a, h, b) => V(a, h, b).applyMatrix4(m), ax = V(1, 0, 0).transformDirection(m), az = U.clone().transformDirection(m), o = { ch: .005, c: 1 };
    for (const a of [-A, A]) for (const b of [-A, A]) fr.beam(q(a, -.08, b), q(a, H, b), P, P, { ...o, up: az });
    for (const [h, w] of [[.155, .058], [1.09, .058], [H - .022, .046]]) for (const k of [-A, A]) { fr.beam(q(-A, h, k), q(A, h, k), P * .86, w, o); fr.beam(q(k, h, -A), q(k, h, A), P * .86, w, o); }
    // 天板と、丸い格子の煙出し
    fr.geo(new T.BoxGeometry(A * 2 + .11, .026, A * 2 + .11), m.clone().multiply(at(0, H + .012, 0)), 1); fr.lathe([[.150, H + .024], [.150, H + .040], [.128, H + .042], [.128, H + .024]], 40, m);
    for (let i = 0; i < 6; i++) { const t = i * PI / 6; fr.tube(Array.from({ length: 17 }, (_, j) => { const e = j / 16 * PI; return q(cos(e) * .137 * cos(t), H + .036 + sin(e) * .092, cos(e) * .137 * sin(t)); }), .0055, { n: 6, up: V(sin(t), .01, -cos(t)) }); }
    for (const e of [.42, .85]) fr.geo(new T.TorusGeometry(.137 * cos(e), .005, 6, 40), m.clone().multiply(at(0, H + .036 + .092 * sin(e), 0, 0, 1, PI / 2)), 1); fr.lathe([[.018, H + .122], [.024, H + .130], [.014, H + .146], [1e-3, H + .150]], 16, m);
    // 和紙の筒と、足もとの灯
    pa.geo(new T.CylinderGeometry(.148, .148, 1.10, 72, 1, true), m.clone().multiply(at(0, .665, 0, PI + s * .5)), 1);
    fr.geo(new T.BoxGeometry(A * 2, .018, A * 2), m.clone().multiply(at(0, .062, 0)), 1); hi.geo(new T.CylinderGeometry(.128, .138, .034, 40), m.clone().multiply(at(0, .092, 0)), 1);
    lights.push(q(0, .30, 0)); }
  const andon = pa.build(paper), waku = fr.build(new T.MeshStandardMaterial({ name: '黒塗り', color: 0x17120f, roughness: .46 })), hiza = hi.build(new T.MeshBasicMaterial({ name: '行灯の灯', color: new T.Color(3.0, 2.3, 1.9) }));
  andon.castShadow = waku.castShadow = hiza.castShadow = false; andon.name = '行灯'; waku.name = '行灯の枠'; hiza.name = '行灯の灯'; G.add(andon, waku, hiza);

  // 杉木立
  const bc = canvas(256, 256), bg = bc.getContext('2d'); bg.strokeStyle = '#fff'; bg.lineCap = 'round';
  { const spray = (x, y, a, l, d) => { const x2 = x + cos(a) * l, y2 = y + sin(a) * l; bg.lineWidth = d ? 5 : 3.2; bg.beginPath(); bg.moveTo(x, y); bg.lineTo(x2, y2); bg.stroke(); if (!d) return; const n = Math.round(l / 9); for (let i = 1; i <= n; i++) { const t = i / n, ll = l * .40 * (1.05 - t * .75) * (.8 + .4 * rnd()); for (const s of [-1, 1]) spray(x + (x2 - x) * t, y + (y2 - y) * t, a + s * (.75 + rnd() * .25), ll, d - 1); } }; spray(2, 128, 0, 238, 2); }
  const bt = tex(bc, { rep: false });
  const tr = new Acc(), lf = new Acc();
  const cedar = (x, z, h) => { const y = gh(x, z) - .2, w = h * .17; tr.tube([V(x, y, z), V(x + .05, y + h * .5, z), V(x, y + h * .97, z)], h * .020, { n: 9, up: V(1, 0, 0), taper: t => 1.25 - t * 1.1, c: .8 });
    const n = Math.round(h * 26); for (let i = 0; i < n; i++) { const t = (i + rnd()) / n, a = i * 2.39996 + rnd() * .5, r = w * (1 - t) ** .74 * lerp(.72, 1.22, rnd()) + .22, yy = y + h * lerp(.12, .985, t), dr = r * lerp(.32, .66, rnd()), hw = r * .46 + .05, c = cos(a), q = sin(a), o = lf.nv, sh = lerp(.55, 1.2, rnd()), roll = (rnd() - .5) * .7;
      for (let k = 0; k <= 3; k++) for (let j = 0; j < 3; j++) { const u = k / 3, e = j - 1, U = r * u * 1.08, W = e * hw, D = -dr * u ** 1.5 - abs(e) * hw * .35 + e * hw * roll; lf.v(V(x + c * U - q * W, yy + D, z + q * U + c * W), V(c * .5 - q * e * .4, .75, q * .5 + c * e * .4).normalize(), u, j / 2, [sh, sh, sh]); }
      for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) { const m = o + k * 3 + j; lf.i.push(m, m + 3, m + 1, m + 1, m + 3, m + 4); } } };
  K.reseed(31); for (let i = 0; i < 44; i++) { const a = lerp(-.12, 1.12, i / 43) * PI + PI, r = lerp(11, 25, rnd()), x = cos(a) * r * 1.15, z = sin(a) * r * .95 + 1; if (abs(x + 8) < 7 && z < -8) continue; if (abs(x) < 3 && z > 0) continue; cedar(x, z, lerp(8.5, 15, rnd())); }
  const leafM = M.snowy(new T.MeshStandardMaterial({ name: '杉', color: 0x1c2b22, roughness: 1, vertexColors: true, side: T.DoubleSide, alphaMap: bt, alphaTest: .42, alphaToCoverage: true }), .86, .34);
  const lm = lf.build(leafM); lm.name = '杉葉'; lm.castShadow = false; lm.receiveShadow = false; G.add(lm); const tm = tr.build(M.shuro); tm.castShadow = false; tm.name = '杉幹'; G.add(tm);

  // 本堂の遠景
  const hd = new Acc(), hs = new Acc(), hg = new Acc(), hx = -12, hz = -27, hy = gh(hx, hz);
  { const w = 6.2, d = 4.6; hs.geo(new T.BoxGeometry(w * 2 + 1, .9, d * 2 + 1), at(hx, hy + .35, hz), .8); for (let i = 0; i <= 6; i++) hd.beam(V(hx - w + i * w / 3, hy + .8, hz + d), V(hx - w + i * w / 3, hy + 4.2, hz + d), .26, .26, { up: V(0, 0, 1) });
    for (let i = 0; i < 6; i++) { const x = hx - w + (i + .5) * w / 3; hg.geo(new T.PlaneGeometry(1.7, 1.9), at(x, hy + 2.05, hz + d - .12), 1); for (let k = -3; k <= 3; k++) hd.beam(V(x + k * .27, hy + 1.1, hz + d - .08), V(x + k * .27, hy + 3.0, hz + d - .08), .035, .04, { up: V(0, 0, 1) }); for (let k = 0; k < 7; k++) hd.beam(V(x - .85, hy + 1.15 + k * .3, hz + d - .08), V(x + .85, hy + 1.15 + k * .3, hz + d - .08), .035, .035); }
    hd.geo(new T.BoxGeometry(w * 2, 3.4, d * 2 - .4), at(hx, hy + 2.5, hz - .1), .4); hd.beam(V(hx - w - .3, hy + 4.15, hz + d), V(hx + w + .3, hy + 4.15, hz + d), .3, .35); hd.beam(V(hx - w - 1, hy + .85, hz + d + .9), V(hx + w + 1, hy + .85, hz + d + .9), 1.4, .12);
    const Ex = w + 2.3, Ez = d + 2.3, rf = q => hy + 4.3 + .36 * q + .075 * q * q, li = (t, q) => .6 * clamp(1 - t / 4) ** 2.4 * clamp(1 - q * .15);
    for (const f of [0, 1, 2, 3]) { const a = f < 2 ? Ex : Ez, D = f < 2 ? Ez : 3.2; hs.grid(120, 22, (u, v) => { const s = lerp(-a, a, clamp(u)), t = a - abs(s), dd = f < 2 ? (abs(s) < Ex - 3 ? D : min(D, t)) : min(D, t), q = clamp(v) * dd, y = rf(q) + li(t, q) + .06 * abs(sin(s * PI / .36)); return { p: f === 0 ? V(hx + s, y, hz + Ez - q) : f === 1 ? V(hx - s, y, hz - Ez + q) : f === 2 ? V(hx + Ex - q, y, hz - s) : V(hx - Ex + q, y, hz + s) }; }, .8, false); }
    hs.beam(V(hx - Ex + 2.8, rf(Ez) + .2, hz), V(hx + Ex - 2.8, rf(Ez) + .2, hz), .5, .7, { c: .9 }); for (const s of [-1, 1]) hd.geo(new T.ConeGeometry(4.2, 3.6, 4, 1), at(hx + s * (Ex - 3.4), rf(Ez) - 2.0, hz, PI / 4, [.04, 1, 1]), .4); }
  const hallT = M.tile.clone(); hallT.name = '本堂瓦'; const hallS = hs.build(M.snowy(hallT, .42, .93)), hallW = hd.build(M.wood); hallS.name = '本堂・屋根'; hallW.name = '本堂・軸部'; hallS.castShadow = hallW.castShadow = false; G.add(hallS, hallW);
  const shoji = hg.build(new T.MeshBasicMaterial({ name: '障子明かり', color: new T.Color(1.15, .56, .22) })); shoji.castShadow = shoji.receiveShadow = false; shoji.name = '障子'; G.add(shoji);

  const stM = M.snowy(M.stone.clone(), .82, .9); stM.name = '石灯籠'; const sm = st.build(stM); sm.name = '石灯籠'; G.add(sm);
  const pvM = M.snowy(M.stone.clone(), 1.02, .75); pvM.name = '参道石'; const pm = pv.build(pvM); pm.castShadow = false; pm.name = '参道'; G.add(pm);
  const gl = glow.build(new T.MeshBasicMaterial({ name: '火袋', color: new T.Color(3.4, 1.75, .62) })); gl.castShadow = gl.receiveShadow = false; gl.name = '火袋'; G.add(gl);
  G.userData = { lights, sky, gh, groundM: snowM };
  return G;
};
