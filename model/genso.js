// 元素の鐘。青銅の鐘と同じ形のまま、色・金属感・粗さを差し替え、状態ごとの演出（硝子と発光、融け落ち、崩壊）をつける。
window.buildGenso = (K, bell, BY) => {
  const { T, V, rnd } = K, { PI, sin, cos, min, max } = Math, C = h => new T.Color(h);
  const src = bell.children.filter(o => o.isMesh), by = n => src.find(o => o.name === n), body = by('鐘身'), inn = by('内面'), extra = new T.Group(); extra.name = '元素の演出'; extra.visible = false;
  const u = { uT: { value: 0 }, uMelt: { value: 0 }, uCut: { value: 9 }, uColA: { value: C('#888') }, uColB: { value: C('#888') }, uPA: { value: new T.Vector4(1, .3, 0, 0) }, uPB: { value: new T.Vector4(1, .3, 0, 0) }, uKA: { value: 0 }, uKB: { value: 0 }, uDecA: { value: 0 }, uDecB: { value: 0 }, uGlow: { value: C('#000') }, uI: { value: 0 } };
  // uP = (金属感, 粗さ, 実体があるか, 液体か)、uK = 硝子の器か
  const common = `uniform float uT,uMelt,uCut,uKA,uKB,uDecA,uDecB,uI; uniform vec3 uColA,uColB,uGlow; uniform vec4 uPA,uPB; varying vec3 vO; varying float vFy;
    float gh(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float gn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z); }\n`;
  const vert = `
    vO=(modelMatrix*vec4(transformed,1.)).xyz; vFy=vO.y;
    if(uMelt>0.){ float an=atan(vO.x,vO.z), n=gn(vec3(sin(an)*2.2,vO.y*.7,cos(an)*2.2)), tt=max(0.,uMelt-(vO.y-${BY.toFixed(2)})*.42-n*.38), fall=3.0*tt*tt; transformed.xz*=1.-.30*n*smoothstep(0.,.7,tt)+.05*sin(vO.y*9.+uT*8.)*smoothstep(0.,.3,tt); transformed.y-=fall; vFy=vO.y-fall; }
    else if(uPB.w>.5){ transformed+=normal*.0035*sin(vO.y*26.-uT*3.+sin(atan(vO.x,vO.z)*5.)*1.5); }\n`;
  const pick = `float gy=uCut-vO.y; if(uCut<4.) gy+=(gn(vec3(vO.x*7.,vO.y*5.,vO.z*7.))-.5)*.16; bool isB=gy>0.; vec4 gP=isB?uPB:uPA; float gK=isB?uKB:uKA, gDec=isB?uDecB:uDecA, gN=1.; if(gDec>0.) gN=gn(vO*13.)*.62+gn(vO*37.)*.38; if(vFy<.035) discard;\n`;
  const solid = pick + `if(gP.z<.5) discard; if(gDec>0.&&gN<gDec) discard;\n`;
  const patch = (m, mode, key) => { m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = common + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + vert); let f = common + s.fragmentShader;
    if (mode === 'depth') f = f.replace('#include <map_fragment>', '#include <map_fragment>\n' + solid);
    else if (mode === 'glass') f = f.replace('#include <color_fragment>', pick + 'if(gK<.5) discard;\n').replace('#include <opaque_fragment>', `
      float gF=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.4); vec3 gS=reflectedLight.directSpecular+reflectedLight.indirectSpecular; float gL=min(1.,dot(gS,vec3(.33))*1.6);
      vec3 gC=gS*1.3+vec3(.55,.66,.78)*gF*.18+uGlow*uI*(.10+.60*gF); gl_FragColor=vec4(gC/max(.05,min(.9,.05+gF*.45+gL)),min(.9,.05+gF*.45+gL));`);
    else f = f.replace('#include <color_fragment>', solid + `diffuseColor.rgb=isB?uColB:uColA; ${mode === 'cast' ? 'diffuseColor.rgb*=clamp(vColor.g/.115,.22,1.12);' : mode === 'inner' ? 'diffuseColor.rgb*=.75;' : ''}\n`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gP.y+(gP.w<.5?(gn(vO*11.)-.5)*.12:0.),.04,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gP.x;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if(gP.w>.5){ vec3 q=vO*7.+vec3(0.,-uT*.7,uT*.25); float e0=gn(q); normal=normalize(normal+.55*vec3(gn(q+vec3(.35,0,0))-e0,gn(q+vec3(0,.35,0))-e0,gn(q+vec3(0,0,.35))-e0)); }')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance+=vec3(1.,.62,.30)*1.6*smoothstep(.045,.0,abs(gy))*step(uCut,3.4); if(gDec>0.) totalEmissiveRadiance+=uGlow*2.2*smoothstep(.055,.0,gN-gDec);`);
    s.fragmentShader = f; }; m.customProgramCacheKey = () => 'genso-' + key; return m; };
  const nm = body.material.normalMap, std = o => new T.MeshStandardMaterial(o);
  const mats = new Map([[body.material, patch(std({ name: '元素・側面', normalMap: nm }), 'body', 'body')], [inn.material, patch(std({ name: '元素・内面', vertexColors: true, side: T.DoubleSide }), 'inner', 'inner')], [by('竜頭').material, patch(std({ name: '元素・鋳物', vertexColors: true }), 'cast', 'cast')]]);
  const depth = patch(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), 'depth', 'depth'), old = src.map(o => o.material);
  const gO = { color: 0xdfe8ef, roughness: .07, metalness: 0, transparent: true, depthWrite: false }, gB = patch(std({ ...gO, name: '硝子・側面', normalMap: nm }), 'glass', 'glassB'), gC = patch(std({ ...gO, name: '硝子・鋳物', vertexColors: true }), 'glass', 'glassC');
  const glass = src.filter(o => o !== inn).map(o => { const m = new T.Mesh(o.geometry, o === body ? gB : gC); m.position.copy(o.position); m.renderOrder = 3; extra.add(m); return m; });
  // 器の中の放電
  const plasma = new T.Mesh(inn.geometry, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: common + 'varying vec3 vN,vV; void main(){ vec3 transformed=position*vec3(.93,.965,.93)+vec3(0.,.02,0.); vO=(modelMatrix*vec4(transformed,1.)).xyz; vec4 m=modelViewMatrix*vec4(transformed,1.); vN=normalMatrix*normal; vV=-m.xyz; vFy=0.; gl_Position=projectionMatrix*m; }',
    fragmentShader: common + 'varying vec3 vN,vV; void main(){ float d=abs(dot(normalize(vN),normalize(vV))), a=atan(vO.x,vO.z), n=gn(vec3(vO.x*5.,vO.y*3.2-uT*.9,vO.z*5.))*.6+gn(vec3(vO.x*13.,vO.y*7.-uT*2.1,vO.z*13.))*.4; float b=smoothstep(.40,.78,n); float k=(uCut-vO.y>0.?uKB:uKA); vec3 c=uGlow*(pow(d,1.6)*(.30+.95*b))+mix(uGlow,vec3(1.),.45)*pow(d,3.)*b*b*.55; gl_FragColor=vec4(c*uI*k*.62,1.); }' })); plasma.renderOrder = 2; extra.add(plasma);

  /* ── 粒子: 1 しぶき 2 放射 3 消散 ── */
  const N = 1500, sp = new Float32Array(N * 3), sn = new Float32Array(N * 3), sr = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const th = rnd() * 2 * PI, y = rnd() * 1.15, p = bell.userData.surf(th, y), n = bell.userData.nrm(th, y); sp.set([p.x, p.y, p.z], i * 3); sn.set([n.x, n.y, n.z], i * 3); sr.set([rnd(), rnd(), rnd()], i * 3); }
  const pg = new T.BufferGeometry(); for (const [k, a] of [['position', sp], ['nr', sn], ['rr', sr]]) pg.setAttribute(k, new T.BufferAttribute(a, 3));
  const pu = { t: { value: 0 }, spr: { value: 1 }, mode: { value: 0 }, rate: { value: 0 }, h: { value: 900 }, col: { value: C('#fff') }, now: { value: 0 } };
  const pts = new T.Points(pg, new T.ShaderMaterial({ uniforms: pu, transparent: true, depthWrite: false, vertexShader: `attribute vec3 nr,rr; uniform float t,mode,rate,h,now,spr; varying float a; varying float hot;
    void main(){ vec3 p=position; float s=.010; a=0.; hot=0.;
      if(mode<1.5){ float q=t-position.y*.42-rr.x*.5; if(q>0.){ p+=nr*(.25+.9*rr.y)*q+vec3(rr.z-.5,.35+1.1*rr.y,rr.x-.5)*q; p.y-=4.9*q*q; float fl=-${BY.toFixed(2)}+.045; if(p.y<fl){ p.y=fl; } a=1.-smoothstep(.9,1.7,q); s=.007+.014*rr.z; } }
      else if(mode<2.5){ float L=.35+.75*rr.y, f=fract(now/L+rr.x*7.); vec3 d=normalize(nr+(rr-.5)*1.3); p+=d*f*(.35+.5*rr.z); a=step(rr.z*.999,rate)*(1.-f)*smoothstep(0.,.06,f); s=.006+.006*rr.y; hot=1.; }
      else { float q=max(0.,t-rr.x*spr); vec3 w=vec3(sin(q*1.6+rr.y*40.),0.,cos(q*1.3+rr.z*40.))*.16*q; p+=nr*(.12+.35*rr.y)*q+vec3(0.,(.10+.42*rr.z)*q,0.)+w; a=(1.-smoothstep(1.6,4.6,q))*step(.001,q); s=.008+.010*rr.y; hot=1.; }
      vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=a>0.?projectionMatrix*m:vec4(2.,2.,2.,1.); gl_PointSize=clamp(h*s*1.8/max(-m.z,.1),1.,22.); }`,
    fragmentShader: 'uniform vec3 col; varying float a,hot; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; vec3 c=hot>.5?col*(1.+2.2*smoothstep(.3,0.,d)):col*(.35+.9*smoothstep(.42,.05,length(gl_PointCoord-vec2(.38,.34)))); gl_FragColor=vec4(c,a*smoothstep(.5,hot>.5?.05:.38,d)); }' })); pts.frustumCulled = false; pts.renderOrder = 4; extra.add(pts);

  /* ── 床にたまる液体 ── */
  const du = { uR: { value: 0 }, uS: { value: 0 } }, pm = std({ name: '液だまり', roughness: .05, metalness: 1, transparent: true });
  pm.onBeforeCompile = s => { Object.assign(s.uniforms, du, { uT: u.uT }); s.vertexShader = 'varying vec2 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP=position.xy;'); s.fragmentShader = 'uniform float uR,uS,uT; varying vec2 vP;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', `
      float an=atan(vP.y,vP.x), rr=length(vP), lim=uR*(.80+.10*sin(an*3.+1.)+.07*sin(an*7.+.4)+.04*sin(an*13.)), ed=lim-rr; if(ed<0.) discard; vec2 dr=vP/max(rr,1e-3); float til=smoothstep(.055,0.,ed)*1.1, rip=.10*uS*sin(rr*34.-uT*13.); vec3 wn=normalize(vec3(dr.x*(til+rip),1.,-dr.y*(til+rip))); normal=normalize((viewMatrix*vec4(wn,0.)).xyz);`); }; pm.customProgramCacheKey = () => 'genso-pool';
  const pool = new T.Mesh(new T.CircleGeometry(1.5, 72), pm); pool.rotation.x = -PI / 2; pool.position.y = -BY + .034; pool.receiveShadow = true; pool.visible = false; extra.add(pool);
  const lamp = new T.PointLight(0xffffff, 0, 5.5, 1.8); lamp.position.set(0, .62, 0);

  let cur = null, active = false, cutT = 9, cutD = .7, hit = 99, melt = -1, dec = 0, decTo = 0, pa = 0, busy = 0, gone = false, goneK = 2.2, I = 0;
  const TOP = BY + 1.72, setP = (s, e, off) => { u['uCol' + s].value.set(e ? e.color : '#888'); u['uP' + s].value.set(e?.metal ?? 1, e?.rough ?? .3, e && e.state !== 'gas' && !off ? 1 : 0, e?.state === 'liquid' ? 1 : 0); u['uK' + s].value = e?.state === 'gas' && !off ? 1 : 0; };
  const enable = b => { active = b; extra.visible = b; src.forEach((o, i) => { o.material = b ? mats.get(old[i]) : old[i]; o.customDepthMaterial = b ? depth : undefined; }); lamp.intensity = 0; if (!b) cur = null; busy = .2; };
  const set = (e, d = .7) => {                                 // 次の元素へ。下から上へ入れ替わる
    const vanished = gone || melt >= 0; setP('A', cur || e, vanished || !cur); u.uDecA.value = u.uDecB.value; u.uDecB.value = 0; if (u.uDecA.value > .9) u.uPA.value.z = 0;
    setP('B', e); cur = e; u.uMelt.value = 0; melt = -1; gone = false; dec = decTo = 0; hit = 99; cutT = 0; cutD = max(.05, d); u.uCut.value = 0; busy = d + .2;
    u.uGlow.value.set(e.glow || (e.half ? '#9fd0ff' : '#000')); I = 0; pu.mode.value = e.half ? 2 : 0; pu.col.value.set(e.half ? '#a9d4ff' : '#fff'); pa = e.half ? min(.30, max(.012, .34 - e.logHalf * .019)) : 0; };
  const strike = v => {
    cutT = cutD; hit = 0; busy = .5; if (!cur) return;
    if (cur.state === 'liquid') { melt = 0; pu.mode.value = 1; pu.t.value = 0; pu.col.value.set(cur.color); pm.color.set(cur.color); pm.metalness = cur.metal; du.uR.value = 0; pool.visible = true; busy = 4; }
    if (cur.vanish) { const k = (1.2 - cur.logHalf) / 4.36; goneK = 2.2 * 11 ** k; decTo = 1.1; pu.mode.value = 3; pu.t.value = 0; pu.spr.value = 2.2 / goneK; pu.col.value.set(cur.glow || '#ffd9a0').lerp(C('#bcd4ff'), cur.glow ? 0 : k); u.uGlow.value.set(cur.glow || '#ffb765').lerp(C('#9cc0ff'), cur.glow ? 0 : k); gone = true; busy = 3; }   // 半減期が短いほど速く消える
    else if (cur.half && cur.state === 'solid') { decTo = min(.50, max(.13, .56 - cur.logHalf * .024)); busy = 2; }          // 半減期が短いほど大きく欠ける
  };
  const update = (dt, now, hpx) => {
    if (!active) return false; u.uT.value = pu.now.value = now; pu.h.value = hpx; pu.t.value += dt; hit += dt; busy -= dt;
    if (cutT < cutD) { cutT += dt; const k = min(1, cutT / cutD); u.uCut.value = k >= 1 ? 9 : BY - .1 + (TOP - BY + .2) * k; } else u.uCut.value = 9;
    if (melt >= 0) { melt += dt; u.uMelt.value = melt + 1e-3; if (melt > 2.8) u.uPB.value.z = 0; const k = min(1, max(0, (melt - .35) / 1.9)); du.uR.value = 1.42 * (1 - (1 - k) ** 2.2); du.uS.value = Math.exp(-max(0, melt - .6) * .9); }
    else if (pool.visible) { du.uR.value -= dt * 1.6; if (du.uR.value <= 0) pool.visible = false; }
    if (decTo) { dec += (decTo - dec) * (1 - Math.exp(-dt * (gone ? goneK : 2.6))); if (gone && dec > 1) u.uPB.value.z = 0; u.uDecB.value = dec; }
    const gas = cur?.state === 'gas'; I += ((gas ? 1 : 0) - I) * (1 - Math.exp(-dt * 5)); u.uI.value = I * (.92 + .08 * sin(now * 23) * sin(now * 7.3)) * (1 + 2.0 * Math.exp(-hit * 3.2));
    pu.rate.value = pa * (1 + 2.5 * Math.exp(-hit * 1.6)) * (cutT >= cutD ? 1 : 0); pts.visible = pu.mode.value > 0; plasma.visible = I > .01; for (const g of glass) g.visible = u.uKA.value + u.uKB.value > 0;
    if (gas) { lamp.color.set(cur.glow); lamp.intensity = u.uI.value * 5.5; } else if (gone) { lamp.color.copy(u.uGlow.value); lamp.intensity = 9 * Math.exp(-hit * 1.1) * min(1, hit * 6); } else lamp.intensity *= Math.exp(-dt * 6);
    return busy > 0 || cur?.state === 'liquid' && melt >= 0 && melt < 3; };
  extra.add(lamp); bell.add(extra);
  return { enable, set, strike, update, lamp, get gone() { return gone; }, u };
};
