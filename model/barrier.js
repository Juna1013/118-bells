// 臨界に届く元素のための、鐘楼を包むバリアと、その中だけで起きる爆発。
//   バリア  正二十面体を細かく分けた球の、六角形（12 か所だけ五角形）のパネル。地面から順に組み上がり、衝撃波が届いた所から光る
//   爆発    火の玉の半径は、強い爆風の式（Sedov-Taylor）と同じく時間の 2/5 乗で広がる。実際は千分の一秒ほどの出来事を、見えるように引き延ばしている
//           壁で止められた炎は、上へのぼって壁ぞいに下りる渦になり、温度が下がるにつれて白から黄、赤、煙へと変わる
//   奥行き  鐘楼の柱や屋根が炎に隠れたり透けたりするよう、先に奥行きだけを描いて、光の筋をそこで止める
window.buildBarrier = (K, { still = false, big = true } = {}) => {
  const { T, V } = K, { PI, sin, cos, min, max, abs, exp, sqrt, hypot } = Math, G = new T.Group(); G.name = 'バリア'; G.visible = false;
  const RB = 6.0, C = V(0, .25, 0), SRC = V(0, 1.25, 0), GY = -.95, RG = sqrt(RB * RB - (C.y - GY) ** 2);
  const u = { uUp: { value: 0 }, uAge: { value: -1 }, uHeat: { value: 0 }, uPow: { value: 1 }, uFade: { value: 1 }, uPre: { value: 0 }, uT: { value: 0 }, uC: { value: C }, uS: { value: SRC }, uR: { value: RB }, uD: { value: null }, uRes: { value: new T.Vector2(1, 1) }, uCam: { value: new T.Vector2(.05, 400) }, uN: { value: null }, uDir: { value: V(0, 0, -1) }, uSoft: { value: still ? .4 : 1 } };

  /* ── 六角形のパネル ── */
  const ico = new T.IcosahedronGeometry(1, 8), P = ico.attributes.position.array, key = (x, y, z) => [x, y, z].map(v => Math.round(v * 1e4)).join(), VS = new Map(); for (let i = 0; i < P.length; i += 9) { const g = V((P[i] + P[i + 3] + P[i + 6]) / 3, (P[i + 1] + P[i + 4] + P[i + 7]) / 3, (P[i + 2] + P[i + 5] + P[i + 8]) / 3).normalize(); for (let k = 0; k < 9; k += 3) { const a = P[i + k], b = P[i + k + 1], c = P[i + k + 2], q = key(a, b, c); (VS.get(q) || VS.set(q, { c: V(a, b, c).normalize(), f: [] }).get(q)).f.push(g); } }
  const pos = [], ctr = [], ed = [], rn = []; for (const { c, f } of VS.values()) { if (C.y + c.y * RB < GY - .7) continue; const ax = V().crossVectors(abs(c.y) > .9 ? V(1, 0, 0) : V(0, 1, 0), c).normalize(), ay = V().crossVectors(c, ax), o = f.map(p => [Math.atan2(p.dot(ay), p.dot(ax)), p]).sort((a, b) => a[0] - b[0]).map(a => a[1]), r = Math.random(); for (let i = 0; i < o.length; i++) for (const [p, e] of [[c, 0], [o[i], 1], [o[(i + 1) % o.length], 1]]) { pos.push(p.x, p.y, p.z); ctr.push(c.x, c.y, c.z); ed.push(e); rn.push(r); } }
  const dg = new T.BufferGeometry(); for (const [k, a, n] of [['position', pos, 3], ['ctr', ctr, 3], ['ed', ed, 1], ['rn', rn, 1]]) dg.setAttribute(k, new T.BufferAttribute(new Float32Array(a), n)); dg.boundingSphere = new T.Sphere(C, 9);
  const wave = `float shock(vec3 w){ float d=distance(w,uS), a=uAge-.02, q=0.; if(uAge>=0.){ float t0=.16*pow(d/uR,2.5); q=smoothstep(0.,.03,uAge-t0)*exp(-max(0.,uAge-t0)*3.6); } return q*uSoft; }\n`;
  const dome = new T.Mesh(dg, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: `attribute vec3 ctr; attribute float ed,rn; uniform float uUp,uR,uAge,uT,uSoft; uniform vec3 uC,uS; varying float vE,vA,vF,vK,vR; varying vec3 vW; ${wave}
    void main(){ float h=clamp((ctr.y+.22)/1.22,0.,1.), g=clamp((uUp*1.35-h-.18*rn)/.17,0.,1.), e=g*g*(3.-2.*g); vec3 cw=uC+ctr*uR; float k=shock(cw); vec3 p=normalize(mix(ctr,position,.25+.75*e)); vec3 w=uC+p*uR*(1.+.10*(1.-e)+.012*k); vW=w; vE=ed; vA=e; vF=g*(1.-g)*4.; vK=k; vR=rn; vec4 m=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*m; }`,
    fragmentShader: `uniform float uT,uHeat,uPow,uAge,uUp; uniform vec3 uC; varying float vE,vA,vF,vK,vR; varying vec3 vW;
    void main(){ if(vA<.01||vW.y<${(GY - .05).toFixed(2)}) discard; vec3 n=normalize(vW-uC), v=normalize(cameraPosition-vW); float bk=dot(n,v)<0.?.38:1., f=pow(clamp(1.-abs(dot(n,v)),0.,1.),2.6), cool=1.-.80*clamp(uHeat*1.3,0.,1.), w=fwidth(vE), l=smoothstep(.945-w*1.2,.975,vE)*mix(1.,.45,smoothstep(.02,.16,w)), in2=smoothstep(.55,1.,vE);
      float sc=smoothstep(.985,1.,sin(vW.y*2.2-uT*1.7)), bl=.5+.5*sin(uT*1.3+vR*40.); vec3 cy=vec3(.16,.62,1.), ht=mix(vec3(1.,.42,.10),vec3(1.,.86,.62),clamp(vK*1.1,0.,1.));
      vec3 c=cy*(l*(.34+.5*f)+f*.34+in2*.030+.012+sc*l*.6+step(.965,vR)*bl*.05)*cool; c+=vec3(.55,.85,1.)*vF*(l*1.5+.22);
      c+=mix(cy,ht,clamp(uHeat*1.2,0.,1.))*(vK*(l*1.1+in2*.10)+uHeat*(l*.16+f*.10)); float base=smoothstep(${(GY + 1.1).toFixed(2)},${GY.toFixed(2)},vW.y); c+=cy*base*base*(.35+.8*l)*cool; gl_FragColor=vec4(c*vA*bk*uPow,1.); }` })); dome.renderOrder = 9; dome.frustumCulled = false;

  /* ── 火の玉。バリアの球の中を、視線にそって少しずつ進みながら重ねる ── */
  const n3 = 32, nd = new Uint8Array(n3 ** 3 * 4); { const g = Array.from({ length: 4 }, () => Float32Array.from({ length: 16 ** 3 }, () => Math.random())), at = (a, x, y, z, m) => a[((z % m + m) % m) * 256 + ((y % m + m) % m) * 16 + ((x % m + m) % m)], sm = t => t * t * (3 - 2 * t), vn = (a, x, y, z, m) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = sm(x - i), e = sm(y - j), h = sm(z - k), L = (p, q, t) => p + (q - p) * t; return L(L(L(at(a, i, j, k, m), at(a, i + 1, j, k, m), f), L(at(a, i, j + 1, k, m), at(a, i + 1, j + 1, k, m), f), e), L(L(at(a, i, j, k + 1, m), at(a, i + 1, j, k + 1, m), f), L(at(a, i, j + 1, k + 1, m), at(a, i + 1, j + 1, k + 1, m), f), e), h); };
    for (let z = 0, o = 0; z < n3; z++) for (let y = 0; y < n3; y++) for (let x = 0; x < n3; x++, o += 4) for (let c = 0; c < 4; c++) nd[o + c] = 255 * (vn(g[c], x / 8, y / 8, z / 8, 4) * .56 + vn(g[c], x / 4, y / 4, z / 4, 8) * .29 + vn(g[c], x / 2, y / 2, z / 2, 16) * .15); }
  const nt = new T.Data3DTexture(nd, n3, n3, n3); nt.format = T.RGBAFormat; nt.minFilter = nt.magFilter = T.LinearFilter; nt.wrapS = nt.wrapT = nt.wrapR = T.RepeatWrapping; nt.needsUpdate = true; u.uN.value = nt;
  const drt = new T.WebGLRenderTarget(4, 4, { depthTexture: new T.DepthTexture(4, 4) }); u.uD.value = drt.depthTexture;
  const fire = new T.Mesh(new T.SphereGeometry(RB * .992, 48, 32), new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false, side: T.BackSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, vertexShader: 'varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
    fragmentShader: `precision highp sampler3D; uniform sampler3D uN; uniform sampler2D uD; uniform vec2 uRes,uCam; uniform vec3 uC,uS,uDir; uniform float uR,uAge,uFade,uPre,uT,uSoft; varying vec3 vW;
    vec3 heat(float t){ t=min(t,1.08); return t<=0.?vec3(0.):vec3(smoothstep(.02,.42,t)*1.25,smoothstep(.16,.78,t)*1.02,smoothstep(.42,1.12,t)*1.02)*(.05+.95*t*t); }
    void main(){ vec3 o=cameraPosition, d=normalize(vW-o), oc=o-uC; float b=dot(oc,d), R=uR*.99, h=b*b-dot(oc,oc)+R*R; if(h<0.) discard; h=sqrt(h); float t0=max(0.,-b-h), t1=-b+h;
      float z=texture2D(uD,gl_FragCoord.xy/uRes).r, lz=uCam.x*uCam.y/(uCam.y-z*(uCam.y-uCam.x)); t1=min(t1,lz/max(.05,dot(d,uDir))); if(d.y<0.) t1=min(t1,(${GY.toFixed(2)}-o.y)/d.y); if(t1<=t0) discard;
      float a=max(uAge,0.), on=step(0.,uAge), rf=uR*1.35*pow(clamp(a/.42,0.,1.),.4), rs=uR*1.02*pow(a/.16,.4), T0=.93*exp(-a/1.35)+.10*exp(-a/3.2), sw=1.9*log(1.+1.7*a), clr=smoothstep(1.7,4.6,a);
      const int N=${big ? 30 : 20}; float dt=(t1-t0)/float(N), t=t0+dt*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); vec3 col=vec3(0.); float al=0.;
      for(int i=0;i<N;i++){ vec3 p=o+d*t; vec3 e=p-uS; float r=length(e);
        if(uPre>0.) col+=(1.-al)*vec3(.10,.36,1.)*uPre*exp(-r*1.5)*dt*1.9;
        if(on>.5&&al<.985){ float rh=length(p.xz), sh=exp(-(r-rs)*(r-rs)*10.)*step(a,.30)*uSoft; col+=(1.-al)*vec3(.65,.82,1.)*sh*dt*.30;
          vec2 m=vec2(rh-3.0,p.y-2.0); float q=dot(m,m), an=sw*exp(-q*.10); m=mat2(cos(an),sin(an),-sin(an),cos(an))*m; vec3 w=vec3(p.xz/max(rh,.01)*(m.x+3.0),m.y+2.0).xzy;
          vec4 n1=texture(uN,w*.085+vec3(0.,-a*.03,0.)), n2=texture(uN,w*.23+vec3(a*.05,-a*.10,.3)), n3=texture(uN,w*.62+vec3(.1,-a*.22,.7)); float n=n1.r*.52+n2.g*.30+n3.b*.18, bil=clamp((n-.36)*3.6,0.,1.);
          float ins=smoothstep(0.,1.1,rf-r-(n1.g-.5)*2.2*(1.-smoothstep(.2,.7,a))); float D=ins*(mix(2.6,(.08+1.6*bil*bil),smoothstep(.12,.8,a))+2.2*bil*exp(-max(0.,p.y+.95)*1.1)*exp(-a*.7))*(1.-clr)*uFade;
          if(D>.002){ float tp=T0*(.52+.95*bil)-.02*r-.10*smoothstep(.5,2.5,a)*(1.-bil); vec3 em=heat(tp); float lit=.030+.05*exp(-a*.6)+.03*clamp((p.y-1.)/4.,0.,1.); vec3 sm=vec3(.62,.60,.66)*lit; float k=1.-exp(-D*dt*1.15); col+=(1.-al)*k*(em+sm); al+=(1.-al)*k; } }
        t+=dt; }
      gl_FragColor=vec4(col*mix(.55,1.,uSoft),al); }` })); fire.position.copy(C); fire.renderOrder = 8; fire.frustumCulled = false; fire.visible = false;

  /* ── 地面の光の輪 ── */
  const ring = new T.Mesh(new T.CylinderGeometry(RG, RG, 1, 128, 1, true), new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying float y,x; void main(){ y=uv.y; x=uv.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float uUp,uHeat,uT,uPow; varying float y,x; void main(){ float s=.75+.25*sin(x*628.+uT*4.); vec3 c=mix(vec3(.16,.62,1.),vec3(1.,.55,.2),clamp(uHeat,0.,1.)); gl_FragColor=vec4(c*pow(clamp(1.-y,0.,1.),3.)*s*smoothstep(0.,.12,uUp)*(.8-.5*clamp(uHeat,0.,1.))*uPow,1.); }' })); ring.position.y = GY + .40; ring.renderOrder = 9;
  G.add(dome, fire, ring);

  let on = false, up = 0, D = 1.1, age = -1, fade = 1, fadeV = 0, pre = 0, preTo = 0, heat = 0, shake = 0, power = 1; const glare = { i: 0, c: new T.Color() }, c0 = new T.Color('#f4f7ff'), c1 = new T.Color('#ffb060'), c2 = new T.Color('#ff4a16'), dir = V(), old = [];
  return {
    G, R: RB, C, glare, u,
    get on() { return on; }, get up() { return up; }, get age() { return age; }, get busy() { return age >= 0 || up > 0 && up < 1; }, get shake() { return shake; },
    raise(b, d = 1.1) { if (b === on) return false; on = b; D = max(.12, d); return b; },
    charge(b) { preTo = b ? 1 : 0; },
    blast(quick) { const on2 = quick && age >= 0 && age < 1.2; age = on2 ? max(.45, min(age, .7)) : 0; fade = on2 ? max(fade, .75) : 1; fadeV = quick ? .9 : 0; power = quick ? .5 : 1;   // 早送りで続けて爆発するときは、点滅させずに一つの炎としてつなぐ
      up = max(up, .98); on = true; preTo = 0; shake = still ? 0 : on2 ? shake : quick ? .3 : 1; },
    clear(d) { if (age >= 0) fadeV = max(fadeV, 1 / max(.2, d)); preTo = 0; },
    warm(b) { G.visible = b; fire.visible = b; u.uAge.value = b ? .5 : -1; u.uUp.value = b ? 1 : 0; },                 // 読み込み中に一度だけ描いて、本番の引っかかりを防ぐ
    off() { on = false; up = 0; age = -1; pre = preTo = 0; glare.i = 0; shake = 0; heat = 0; G.visible = false; },
    // 鐘楼や境内の奥行きだけを先に描く（スマホでは半分の大きさ）
    prepass(R, scene, cam) { fire.visible = G.visible && (age >= 0 || pre > .01 || u.uAge.value >= 0); if (!fire.visible) return; const s = R.getDrawingBufferSize(u.uRes.value), w = max(1, big ? s.x : s.x >> 1), h = max(1, big ? s.y : s.y >> 1); if (drt.width !== w || drt.height !== h) drt.setSize(w, h); G.visible = false; old.length = 0; scene.traverse(o => { if (o.visible && (o.isPoints || o.isMesh && o.material.transparent)) { old.push(o); o.visible = false; } }); const a = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = false; R.setRenderTarget(drt); R.clear(); R.render(scene, cam); R.setRenderTarget(null); R.shadowMap.needsUpdate = a; old.forEach(o => o.visible = true); G.visible = true; u.uCam.value.set(cam.near, cam.far); cam.getWorldDirection(u.uDir.value); },
    update(dt, now) {
      if (!on && up <= 0 && age < 0) { G.visible = false; return; } G.visible = true; u.uT.value = now; if (age < 0 || age > 2.4 || fadeV) { const k = on ? dt / D : age >= 0 && fade > .1 ? 0 : -dt / .7; up = min(1, max(0, up + k)); }
      pre += (preTo - pre) * (1 - exp(-dt * (preTo ? 6 : 14))); if (age >= 0) { age += dt; if (fadeV) fade = max(0, fade - fadeV * dt); if (age > 5 || fade <= 0) age = -1; }
      shake *= exp(-dt * 3.4); if (shake < .01) shake = 0; const k = age >= 0 ? exp(-age / .95) * fade : 0; heat += ((age >= 0 ? min(1, k * 1.3) : 0) - heat) * (1 - exp(-dt * (age >= 0 && age < .3 ? 30 : 4)));
      glare.i = age >= 0 ? (90 * exp(-age / .14) + 26 * exp(-age / 1.1)) * power * fade * (still ? .4 : 1) * (.9 + .1 * sin(now * 31) * sin(now * 13)) : 0; if (k > .5) glare.c.copy(c1).lerp(c0, (k - .5) * 2); else glare.c.copy(c2).lerp(c1, k * 2);
      u.uUp.value = up; u.uAge.value = age; u.uFade.value = fade * (power < 1 ? .30 : 1); u.uPre.value = pre; u.uHeat.value = heat; u.uSoft.value = still ? .4 : power < 1 ? .55 : 1; }
  };
};
