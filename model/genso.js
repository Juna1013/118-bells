// 元素の鐘。青銅の鐘と同じ形のまま、色・金属感・粗さを差し替え、fate.js が決めた「起きること」（散る、割れる、錆びる、融ける…）と対策（氷、樹脂、鋼の輪…）を見せる。
// 模様や変形の計算は、揺れや落下でずれないよう、すべて鐘に固定した座標 vO（青銅の鐘が静止しているときの世界座標と同じ）で行う。
window.buildGenso = (K, bell, BY, still = false) => {
  const { T, V, rnd } = K, { PI, sin, cos, min, max, abs, sqrt } = Math, C = h => new T.Color(h);
  const src = bell.children.filter(o => o.isMesh), by = n => src.find(o => o.name === n), body = by('鐘身'), inn = by('内面'), extra = new T.Group(); extra.name = '元素の演出'; extra.visible = false;
  const u = { uT: { value: 0 }, uMelt: { value: 0 }, uCut: { value: 9 }, uColA: { value: C('#888') }, uColB: { value: C('#888') }, uPA: { value: new T.Vector4(1, .3, 0, 0) }, uPB: { value: new T.Vector4(1, .3, 0, 0) }, uKA: { value: 0 }, uKB: { value: 0 }, uDecA: { value: 0 }, uDecB: { value: 0 }, uGlow: { value: C('#000') }, uI: { value: 0 },
    uBI: { value: new T.Matrix4() }, uFl: { value: .035 }, uFx: { value: null }, uFr: { value: new T.Vector3(1, .3, 60) }, uCrt: { value: new T.Vector4(.05, .01, 0, 0) }, uCr: { value: null }, uCk: { value: new T.Vector2() }, uStA: { value: C('#000') }, uStB: { value: C('#000') }, uSk: { value: new T.Vector4(0, 0, .85, .85) }, uHot: { value: C('#000') }, uHotA: { value: C('#000') }, uSq: { value: 0 } };
  // uP = (金属感, 粗さ, 実体があるか, 液体か)、uK = 0 なし / .45 むき出しの気体 / 1 硝子の器 / 2 氷 / 3 樹脂などの透明な膜、uFx = かけらの向きと位置（shards.js）、uFr = 割れ口（種類, 粗さ, 粒の細かさ）、uCrt = 撞座の欠け（半径, 深さ, 量 A, B）、uCk = ひびの濃さ（A, B）、uSk = (錆などの広がり A, B, その粗さ A, B)
  const common = `uniform float uT,uMelt,uCut,uKA,uKB,uDecA,uDecB,uI; uniform vec3 uColA,uColB,uGlow; uniform vec4 uPA,uPB,uSk; uniform mat4 uBI; uniform float uFl,uSq; uniform vec4 uCrt; uniform vec3 uFr; uniform vec2 uCk; uniform sampler2D uCr; uniform vec3 uStA,uStB,uHot,uHotA; varying vec3 vO; varying float vFy,vId;
    float gh(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float gn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z); }
    float gw(vec3 x){ vec3 p=vec3(.8*x.x+.6*x.z,x.y,.8*x.z-.6*x.x); p+=1.9*(vec3(gn(p*.55),gn(p*.55+7.),gn(p*.55+13.))-.5); return gn(p)*.52+gn(p.yzx*2.3+4.)*.28+gn(p.zxy*5.7+9.)*.20; }
    const vec3 HP=vec3(.415,${(BY + .406).toFixed(3)},0.);
    float gc(vec3 p, float cr){ return smoothstep(cr,cr*.62,distance(p,HP)); }                      // 撞座の欠けの形
    vec3 gfr(vec3 p, vec3 n){                                                                       // 割れ口の凹凸
      if(uFr.x<.5){ float d=distance(p,HP)+.020*gn(p*17.); vec3 q=normalize(p-HP+1e-4); return normalize(n+q*.34*sin(d*150.+4.*gn(p*31.))*(.4+gn(p*9.))+.10*(vec3(gn(p*60.),gn(p*60.+9.),gn(p*60.+19.))-.5)); }
      if(uFr.x<1.5){ vec3 q=p*uFr.z, g=floor(q), id=vec3(0.); float bd=9.; for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){ vec3 c=g+vec3(x,y,z)+53., e=c-53.+vec3(gh(c),gh(c+5.3),gh(c+11.7)); float d=dot(e-q,e-q); if(d<bd){ bd=d; id=c; } } return normalize(n+1.15*(vec3(gh(id+1.7),gh(id+6.1),gh(id+13.9))-.5)); }
      return normalize(n+1.1*(vec3(gn(p*150.),gn(p*150.+9.),gn(p*150.+19.))-.5)+.6*(vec3(gn(p*48.),gn(p*48.+9.),gn(p*48.+19.))-.5)); }\n`;
  const vert = `
    vO=(uBI*modelMatrix*vec4(transformed,1.)).xyz; vFy=vO.y; vId=0.; bool vb=vO.y<uCut; float ca=vb?uCrt.w:uCrt.z;
    if(ca>0.&&vO.x>.2){ float cr=uCrt.x*(.72+.56*gn(vO*26.)), k=gc(vO,cr)*ca, rr=length(vO.xz); if(rr>.385) transformed.xz*=mix(1.,min(1.,(.4345-.049*(vO.y-${BY.toFixed(2)})-uCrt.y*k*(.7+.6*gn(vO*55.)))/rr),step(.02,k)); }
    if(uMelt>0.){ float an=atan(vO.x,vO.z), n=gn(vec3(sin(an)*2.2,vO.y*.7,cos(an)*2.2)), tt=max(0.,uMelt-(vO.y-${BY.toFixed(2)})*.42-n*.38), fall=3.0*tt*tt; transformed.xz*=1.-.30*n*smoothstep(0.,.7,tt)+.05*sin(vO.y*9.+uT*8.)*smoothstep(0.,.3,tt); transformed.y-=fall; vFy=vO.y-fall; }
    else if((vb?uPB.w:uPA.w)>.5){ transformed+=normal*.0035*sin(vO.y*26.-uT*3.+sin(atan(vO.x,vO.z)*5.)*1.5); }
    if(uSq>0.){ float h=vO.y-${BY.toFixed(2)}; transformed.y-=uSq*(.26*h+.10*h*(vO.x*.9+vO.z*.5)); transformed.xz*=1.+uSq*.24*(1.-smoothstep(0.,1.3,h)); }
    else if(uSq<0.){ transformed.y+=uSq*.085*(2.36-vO.y); transformed.xz*=1.+uSq*.07*smoothstep(.9,1.9,vO.y); }
    #ifdef SHARD
    ivec2 ci=ivec2(int(cid+.5),0); vec4 q=texelFetch(uFx,ci,0); vec3 mv=texelFetch(uFx,ci+ivec2(0,1),0).xyz; transformed+=2.*cross(q.xyz,cross(q.xyz,transformed)+q.w*transformed)+mv; vFy=9.;
    #ifdef USE_FRAG_N
    vec3 on=objectNormal; on+=2.*cross(q.xyz,cross(q.xyz,on)+q.w*on); vNormal=normalize(normalMatrix*on);
    #endif
    #endif\n`;
  const pick = `float gy=uCut-vO.y; if(uCut<4.) gy+=(gn(vec3(vO.x*7.,vO.y*5.,vO.z*7.))-.5)*.16; bool isB=gy>0.; vec4 gP=isB?uPB:uPA; float gK=isB?uKB:uKA, gDec=isB?uDecB:uDecA, gN=1., gSk=isB?uSk.y:uSk.x, gSm=0.; if(gSk>0.){ float th=mix(.80,.16,gSk); gSm=smoothstep(th-.04,th+.14,gw(vO*6.)); } if(gDec>0.) gN=gn(vO*13.)*.62+gn(vO*37.)*.38; if(vFy<uFl) discard;\n`;
  const solid = pick + `if(gP.z<.5) discard; if(gDec>0.&&gN<gDec) discard;\n`;
  const patch = (m, mode, key, shard) => { m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = (mode === 'depth' ? '' : '#define USE_FRAG_N\n') + (shard ? '#define SHARD\nattribute float cid; uniform sampler2D uFx;\n' : '') + common + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + vert + (mode === 'glass' ? 'if((vb?uKB:uKA)>2.5) transformed+=normal*.011;\n' : '')); let f = common + s.fragmentShader;
    if (mode === 'depth') f = f.replace('#include <map_fragment>', '#include <map_fragment>\n' + solid);
    else if (mode === 'glass') f = f.replace('#include <color_fragment>', pick + 'if(gK<.3) discard;\n').replace('#include <opaque_fragment>', `
      float gF=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.4); vec3 gS=reflectedLight.directSpecular+reflectedLight.indirectSpecular; float gL=min(1.,dot(gS,vec3(.33))*1.6);
      vec3 gC=gS*1.3+vec3(.55,.66,.78)*gF*.18+uGlow*uI*(.10+.60*gF); float gA=min(.9,.05+gF*.45+gL); if(gK>1.5&&gK<2.5){ float fr=smoothstep(.36,.68,gw(vO*9.)), li=.10+min(1.,dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(.33))*1.3); gC+=vec3(.80,.90,1.)*li*(.16+.42*fr)+uGlow*uI*.10*fr; gA=min(.95,gA+.18+.42*fr); }
      if(gK<.7){ gC=uGlow*uI*(.05+.95*gF)+mix(uGlow,vec3(1.),.5)*gL*.35*uI; gA=min(.75,(.04+.60*gF+.25*gL)*min(1.,uI)); }                      // むき出しの気体: 光の輪郭だけ
      gl_FragColor=vec4(gC/max(.05,gA),gA);`);
    else f = f.replace('#include <color_fragment>', solid + `diffuseColor.rgb=isB?uColB:uColA; ${mode === 'cast' ? 'diffuseColor.rgb*=clamp(vColor.g/.115,.22,1.12);' : mode === 'inner' ? 'diffuseColor.rgb*=.75;' : ''} diffuseColor.rgb=mix(diffuseColor.rgb,isB?uStB:uStA,gSm);
      float gFr=${mode === 'cap' ? '1.' : '0.'}, gCk=0.; { float a=isB?uCrt.w:uCrt.z; if(a>0.&&vO.x>.2) gFr=max(gFr,a*smoothstep(.25,.55,gc(vO,uCrt.x*(.72+.56*gn(vO*26.))))); a=isB?uCk.y:uCk.x; if(a>0.){ gCk=a*texture2D(uCr,vec2(atan(vO.x,vO.z)/6.28318+.5,(vO.y-${BY.toFixed(2)})/1.3)).r; diffuseColor.rgb*=1.-.93*gCk; } } diffuseColor.rgb=mix(diffuseColor.rgb,(isB?uColB:uColA)*(uFr.x>1.5?.72:1.12),gFr);\n`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(clamp(gP.y+(gP.w<.5?(gn(vO*11.)-.5)*.12:0.),.04,1.),isB?uSk.w:uSk.z,gSm); roughnessFactor=mix(mix(roughnessFactor,uFr.y,gFr),.95,gCk);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gP.x*(1.-gSm)*(1.-gCk);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if(gFr>.01){ vec3 fn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))); fn=dot(fn,normal)<0.?-fn:fn; mat3 iv=mat3(viewMatrix); normal=normalize(mix(normal,iv*gfr(vO,transpose(iv)*fn),gFr)); }\n if(gP.w>.5){ vec3 q=vO*7.+vec3(0.,-uT*.7,uT*.25); float e0=gn(q); normal=normalize(normal+.55*vec3(gn(q+vec3(.35,0,0))-e0,gn(q+vec3(0,.35,0))-e0,gn(q+vec3(0,0,.35))-e0)); }')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance+=vec3(1.,.62,.30)*1.6*smoothstep(.045,.0,abs(gy))*step(uCut,3.4); if(gDec>0.) totalEmissiveRadiance+=uGlow*2.2*smoothstep(.055,.0,gN-gDec); totalEmissiveRadiance+=(isB?uHot:uHotA)*(.75+.5*gn(vO*5.+vec3(0.,-uT*.25,0.)));`);
    s.fragmentShader = f; }; m.customProgramCacheKey = () => 'genso-' + key; return m; };
  const nm = body.material.normalMap, std = o => new T.MeshStandardMaterial(o);
  const mats = new Map([[body.material, patch(std({ name: '元素・側面', normalMap: nm, side: T.DoubleSide }), 'body', 'body')], [inn.material, patch(std({ name: '元素・内面', vertexColors: true, side: T.DoubleSide }), 'inner', 'inner')], [by('竜頭').material, patch(std({ name: '元素・鋳物', vertexColors: true, side: T.DoubleSide }), 'cast', 'cast')]]);
  const depth = patch(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), 'depth', 'depth'), old = src.map(o => o.material);
  /* ── かけら（形と運動は shards.js）、細かい破片、ひび ── */
  const sh = buildShards(K, bell, BY), sBody = patch(std({ name: 'かけら・側面', normalMap: nm, side: T.DoubleSide }), 'body', 'bodyS', true), sInn = patch(std({ name: 'かけら・内面', vertexColors: true, side: T.DoubleSide }), 'inner', 'innerS', true), sCast = patch(std({ name: 'かけら・紐', vertexColors: true, side: T.DoubleSide }), 'cast', 'castS', true), sCap = patch(std({ name: '割れ口', side: T.DoubleSide }), 'cap', 'capS', true), sDep = patch(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }), 'depth', 'depthS', true); u.uFx.value = sh.tex;
  for (const [o, g] of sh.parts) { const m = new T.Mesh(g, !o ? sCap : o === body ? sBody : o === inn ? sInn : sCast); m.castShadow = o !== inn; m.receiveShadow = true; m.customDepthMaterial = sDep; m.frustumCulled = false; sh.G.add(m); } extra.add(sh.G);
  const cv = K.canvas(2048, 1024), cx = cv.getContext('2d'), ct = new T.CanvasTexture(cv); ct.generateMipmaps = false; ct.minFilter = T.LinearFilter; ct.wrapS = T.RepeatWrapping; u.uCr.value = ct;
  const crackMap = (X, rim) => {                               // ひび: 撞座から枝分かれしながら延びる。X が 1 を超えると、ふちまで届く
    cx.fillStyle = '#000'; cx.fillRect(0, 0, 2048, 1024); cx.strokeStyle = '#fff'; cx.lineCap = 'round'; const PX = 2048 / (2 * PI * .40), PYy = 1024 / 1.3, run = (x, y, a, L, w) => { let l = 0; while (l < L && y > .001 && y < 1.2) { const d = .012 + .012 * Math.random(), k = 1 - .75 * l / L; a += (Math.random() - .5) * .75; const x2 = x + cos(a) * d, y2 = y + sin(a) * d; cx.lineWidth = max(1.1, w * k * PX); cx.beginPath(); cx.moveTo((.75 + x / (2 * PI * .40)) * 2048, 1024 - y * PYy); cx.lineTo((.75 + x2 / (2 * PI * .40)) * 2048, 1024 - y2 * PYy); cx.stroke(); if (Math.random() < .10 && L - l > .06) run(x, y, a + (Math.random() < .5 ? -.7 : .7), (L - l) * .5, w * .6); x = x2; y = y2; l += d; } };
    const n = 3 + Math.round(3 * X), a0 = Math.random() * 6; for (let i = 0; i < n; i++) { const a = a0 + (i + Math.random() * .5) / n * 2 * PI; run(cos(a) * rim * .8, .406 + sin(a) * rim * .8, a, (.05 + .16 * X * Math.random() + .08 * X) * (X > 1 ? 1.3 : 1), .0012 + .0012 * X); } if (X > 1) { run(0, .406 + rim * .7, PI / 2, .24 * X, .004); run(-.05, .406 - rim * .5, -PI / 2, .6, .004); } ct.needsUpdate = true; };
  const NC = 1500, cb = new T.TetrahedronGeometry(1, 0), chG = new T.InstancedBufferGeometry(), a0 = new Float32Array(NC * 3), a1 = new Float32Array(NC * 3), a2 = new Float32Array(NC * 4); chG.setAttribute('position', cb.attributes.position); chG.setAttribute('normal', cb.attributes.normal); chG.setAttribute('p0', new T.InstancedBufferAttribute(a0, 3)); chG.setAttribute('v0', new T.InstancedBufferAttribute(a1, 3)); chG.setAttribute('rr', new T.InstancedBufferAttribute(a2, 4)); chG.instanceCount = 0;
  const hu = { q: { value: 0 } }, chM = std({ name: '細かい破片', side: T.DoubleSide, flatShading: true }); chM.onBeforeCompile = s => { s.uniforms.q = hu.q; s.vertexShader = 'attribute vec3 p0,v0; attribute vec4 rr; uniform float q;\n' + s.vertexShader.replace('#include <begin_vertex>', `
      float fy=max(abs(p0.x+v0.x*.5),abs(p0.z+v0.z*.5))<2.42?.006:-.90, tl=(v0.y+sqrt(max(0.,v0.y*v0.y+19.62*(p0.y-fy))))/9.81, t=min(q,tl), b=max(0.,q-tl), vb=(9.81*tl-v0.y)*(.10+.16*rr.y), tb=2.*vb/9.81, t2=min(b,tb); vec3 c=p0+v0*t; c.y-=4.905*t*t; c.y=max(c.y,fy);
      c.xz+=(v0.xz*.55+(rr.zw-.5)*1.1*(.4+rr.y))*t2; c.y+=vb*t2-4.905*t2*t2; float an=(t+t2)*(6.+22.*rr.z)+rr.w*6.3; vec3 k=normalize(rr.xyz-.5+.01), p=position*vec3(1.,.42+.5*rr.y,.8)*rr.x; p=p*cos(an)+cross(k,p)*sin(an)+k*dot(k,p)*(1.-cos(an)); vec3 transformed=q>0.?c+p:vec3(0.,-9.,0.);`); }; chM.customProgramCacheKey = () => 'genso-chip';
  const chips = new T.Mesh(chG, chM); chips.frustumCulled = false; chips.visible = false; chips.name = '細かい破片'; chips.receiveShadow = true;
  const spray = (b, pw, n, R) => {                             // 細かい破片。大きさはひびの枝分かれの長さ、撞座に近いほど多い
    chM.color.set(cur.color); chM.metalness = cur.metal; chM.roughness = b.face[1]; bell.updateWorldMatrix(true, false); const v = V(); for (let i = 0; i < n; i++) { const e = Math.random(), near = Math.random() < (R ? 1 : .45), d = near ? (R || .22) * sqrt(e) : 0, a = Math.random() * 2 * PI, y = near ? .406 + sin(a) * d : Math.random() * 1.12, th = near ? PI / 2 + cos(a) * d / .4 : Math.random() * 2 * PI; if (y < .01) { i--; continue; } const p = bell.userData.surf(th, y, near ? .004 : -.03 * Math.random()), q = Math.hypot(p.x - .4, p.y - .406, p.z), w = b.out(q, pw) * (.4 + 1.3 * Math.random()) * (near ? .8 : .5), z = min(.014, max(.0022, b.size(q, pw) * .5)) * (.45 + 1.1 * Math.random() ** 2);
      v.copy(p).applyMatrix4(bell.matrixWorld); a0.set([v.x, v.y, v.z], i * 3); const r = Math.hypot(p.x, p.z); a1.set([p.x / r * w + (Math.random() - .5) * w, (Math.random() - .35) * w, p.z / r * w + (Math.random() - .5) * w], i * 3); a2.set([z, Math.random(), Math.random(), Math.random()], i * 4); }
    for (const k of ['p0', 'v0', 'rr']) chG.attributes[k].needsUpdate = true; chG.instanceCount = n; hu.q.value = 1e-3; chips.visible = n > 0; };
  const split = b => { for (const m of [body, inn, by('袈裟襷・乳・撞座')]) m.visible = !b; if (!b) sh.reset(); };
  const gO = { color: 0xdfe8ef, roughness: .07, metalness: 0, transparent: true, depthWrite: false }, gB = patch(std({ ...gO, name: '硝子・側面', normalMap: nm }), 'glass', 'glassB'), gC = patch(std({ ...gO, name: '硝子・鋳物', vertexColors: true }), 'glass', 'glassC');
  const glass = src.filter(o => o !== inn).map(o => { const m = new T.Mesh(o.geometry, o === body ? gB : gC); m.position.copy(o.position); m.renderOrder = 3; extra.add(m); return m; });
  // 器の中の放電
  const plasma = new T.Mesh(inn.geometry, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: common + 'varying vec3 vN,vV; void main(){ vec3 transformed=position*vec3(.93,.965,.93)+vec3(0.,.02,0.); vO=(uBI*modelMatrix*vec4(transformed,1.)).xyz; vId=0.; vec4 m=modelViewMatrix*vec4(transformed,1.); vN=normalMatrix*normal; vV=-m.xyz; vFy=0.; gl_Position=projectionMatrix*m; }',
    fragmentShader: common + 'varying vec3 vN,vV; void main(){ float d=abs(dot(normalize(vN),normalize(vV))), a=atan(vO.x,vO.z), n=.5+(gw(vec3(vO.x*4.2,vO.y*2.8-uT*.8,vO.z*4.2))-.5)*1.25; float b=smoothstep(.40,.78,n); float k=(uCut-vO.y>0.?uKB:uKA); k=k>2.5||k<.3?0.:k<.7?1.25:1.; vec3 c=uGlow*(pow(d,1.6)*(.30+.95*b))+mix(uGlow,vec3(1.),.45)*pow(d,3.)*b*b*.55; gl_FragColor=vec4(c*uI*k*.62,1.); }' })); plasma.renderOrder = 2; extra.add(plasma);

  /* ── 粒子: 1 しぶき 2 放射 3 消散 4 炎・湯気 5 火花 6 粉 ── */
  const N = 1500, sp = new Float32Array(N * 3), sn = new Float32Array(N * 3), sr = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const th = rnd() * 2 * PI, y = rnd() * 1.15, p = bell.userData.surf(th, y), n = bell.userData.nrm(th, y); sp.set([p.x, p.y, p.z], i * 3); sn.set([n.x, n.y, n.z], i * 3); sr.set([rnd(), rnd(), rnd()], i * 3); }
  const pg = new T.BufferGeometry(); for (const [k, a] of [['position', sp], ['nr', sn], ['rr', sr]]) pg.setAttribute(k, new T.BufferAttribute(a, 3));
  const pu = { t: { value: 0 }, spr: { value: 1 }, mode: { value: 0 }, rate: { value: 0 }, h: { value: 900 }, col: { value: C('#fff') }, now: { value: 0 }, fl: { value: -BY + .045 }, soft: { value: 0 }, fade: { value: 1 } };
  const pts = new T.Points(pg, new T.ShaderMaterial({ uniforms: pu, transparent: true, depthWrite: false, vertexShader: `attribute vec3 nr,rr; uniform float t,mode,rate,h,now,spr,fl,soft,fade; varying float a; varying float hot;
    void main(){ vec3 p=position; float s=.010; a=0.; hot=0.;
      if(mode<1.5){ float q=t-position.y*.42-rr.x*.5; if(q>0.){ p+=nr*(.25+.9*rr.y)*q+vec3(rr.z-.5,.35+1.1*rr.y,rr.x-.5)*q; p.y-=4.9*q*q; if(p.y<fl){ p.y=fl; } a=1.-smoothstep(.9,1.7,q); s=.007+.014*rr.z; } }
      else if(mode<2.5){ float L=.35+.75*rr.y, f=fract(now/L+rr.x*7.); vec3 d=normalize(nr+(rr-.5)*1.3); p+=d*f*(.35+.5*rr.z); a=step(rr.z*.999,rate)*(1.-f)*smoothstep(0.,.06,f); s=.006+.006*rr.y; hot=1.; }
      else if(mode>3.5&&mode<4.5){ float f=fract(now*(.55+.5*rr.y)+rr.x*9.); p+=nr*(.03+.10*f)+vec3(sin(now*5.+rr.x*40.)*.05*f,f*(.45+.75*rr.z),cos(now*4.+rr.y*40.)*.05*f); a=step(rr.z*.999,rate)*(1.-f)*smoothstep(0.,.12,f)*mix(.9,.22,soft); s=mix(.030*(1.-f)+.010,.030+.045*f,soft); hot=1.-soft; }
      else if(mode>4.5&&mode<5.5){ float q=t-rr.x*.12; vec3 d=normalize(vec3(rr.y*1.2-.1,rr.z-.25,rr.x*7.-floor(rr.x*7.)-.5)); p=vec3(.44,.406,0.)+d*(.8+2.6*rr.z)*max(q,0.); p.y-=4.9*q*q; if(p.y<fl) p.y=fl; a=q>0.&&rr.y<.4?1.-smoothstep(.25,.95,q):0.; s=.006+.006*rr.x; hot=1.; }
      else if(mode>6.5){ float f=fract(now*(.55+.5*rr.y)+rr.x*9.), g=(1.-f)*(1.-f); vec3 d=normalize(nr*vec3(1.,.4,1.)+(rr-.5)*.5); p+=d*g*(.75+.9*rr.z); a=step(rr.z*.999,rate)*smoothstep(0.,.35,f)*(1.-smoothstep(.93,1.,f)); s=.011+.022*f*f; hot=1.; }
      else if(mode>5.5){ float q=max(0.,t-rr.x*spr); p+=nr*(.03+.16*rr.y)*q; p.y-=1.4*q*q; if(p.y<fl) p.y=fl; a=step(.001,q)*(1.-smoothstep(2.2,4.2,q)); s=.006+.010*rr.z; }
      else { float q=max(0.,t-rr.x*spr); vec3 w=vec3(sin(q*1.6+rr.y*40.),0.,cos(q*1.3+rr.z*40.))*.16*q; p+=nr*(.12+.35*rr.y)*q+vec3(0.,(.10+.42*rr.z)*q,0.)+w; a=(1.-smoothstep(1.6,4.6,q))*step(.001,q); s=.008+.010*rr.y; hot=1.; }
      a*=fade; vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=a>0.?projectionMatrix*m:vec4(2.,2.,2.,1.); gl_PointSize=clamp(h*s*1.8/max(-m.z,.1),1.,22.); }`,
    fragmentShader: 'uniform vec3 col; varying float a,hot; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; vec3 c=hot>.5?col*(1.+2.2*smoothstep(.3,0.,d)):col*(.35+.9*smoothstep(.42,.05,length(gl_PointCoord-vec2(.38,.34)))); gl_FragColor=vec4(c,a*smoothstep(.5,hot>.5?.05:.38,d)); }' })); pts.frustumCulled = false; pts.renderOrder = 4; extra.add(pts);

  /* ── 炎と煙。大きなやわらかい粒を重ねる ── */
  const fu = { now: pu.now, h: pu.h, k: { value: 0 }, sq: u.uSq, col: { value: C('#fff') } }, flame = (n, smk) => {
    const g = new T.BufferGeometry(); for (const [k, a] of [['position', sp], ['nr', sn], ['rr', sr]]) g.setAttribute(k, new T.BufferAttribute(a.subarray(0, n * 3), 3));
    const m = new T.Points(g, new T.ShaderMaterial({ uniforms: { ...fu, smk: { value: smk } }, transparent: true, depthWrite: false, blending: smk ? T.NormalBlending : T.AdditiveBlending, vertexShader: `attribute vec3 nr,rr; uniform float now,h,k,sq,smk; varying float a,f,sd;
      void main(){ sd=rr.x*50.; f=fract(now*mix(.95+.8*rr.y,.26+.16*rr.y,smk)+rr.x*9.7); vec3 p=position; float q=max(sq,0.); p.xz*=1.+.22*q*(1.-smoothstep(0.,1.2,p.y)); p.y*=1.-.32*q;
        p+=nr*(.02+.05*f); p.xz*=1.-.50*f*smoothstep(.1,1.3,p.y+f); p.y+=f*mix(.40+.85*rr.z,1.4+.8*rr.z,smk)*(.55+.45*min(k,1.6)); p.x+=sin(now*3.1+sd+f*4.)*mix(.05,.16,smk)*f; p.z+=cos(now*2.7+sd*1.3+f*4.)*mix(.05,.16,smk)*f;
        a=step(fract(rr.x*13.7),k*.95)*smoothstep(0.,mix(.14,.25,smk),f)*pow(1.-f,mix(1.1,1.5,smk)); float s=mix(.56*(1.-.42*f)*(.60+.65*rr.y),.26+.60*f,smk);
        vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=a>0.?projectionMatrix*m:vec4(2.,2.,2.,1.); gl_PointSize=clamp(h*s*1.8/max(-m.z,.1),1.,420.); }`,
      fragmentShader: `uniform vec3 col; uniform float now,smk; varying float a,f,sd; float hs(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float ns(vec2 x){ vec2 i=floor(x),g=fract(x); g=g*g*(3.-2.*g); return mix(mix(hs(i),hs(i+vec2(1,0)),g.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),g.x),g.y); }
      void main(){ vec2 q=vec2(gl_PointCoord.x-.5,.5-gl_PointCoord.y); float n=ns(gl_PointCoord*3.4+vec2(sd,now*2.6+sd))*.65+ns(gl_PointCoord*7.+vec2(sd*2.,now*4.))*.35;
        if(smk>.5){ float e=smoothstep(.5,.12,length(q)+(n-.5)*.28); gl_FragColor=vec4(mix(vec3(.19,.20,.24),col*.55,.55*(1.-f)*(1.-f)),a*e*.17); return; }
        float d=length(vec2(q.x*(2.1+2.6*max(q.y+.16,0.)),q.y*.98)), e=smoothstep(.47,.04,d+(n-.5)*(.22+.30*f)); gl_FragColor=vec4(col*(.45+1.25*e)+vec3(1.,.93,.86)*.22*e*e*e*(1.-f),a*e*.30); }` })); m.frustumCulled = false; m.renderOrder = smk ? 5 : 6; m.visible = false; extra.add(m); return m; }, fires = [flame(80, 1), flame(260, 0)];

  /* ── 床にたまる液体 ── */
  const du = { uR: { value: 0 }, uS: { value: 0 } }, pm = std({ name: '液だまり', roughness: .05, metalness: 1, transparent: true });
  pm.onBeforeCompile = s => { Object.assign(s.uniforms, du, { uT: u.uT }); s.vertexShader = 'varying vec2 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP=position.xy;'); s.fragmentShader = 'uniform float uR,uS,uT; varying vec2 vP;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', `
      float an=atan(vP.y,vP.x), rr=length(vP), lim=uR*(.80+.10*sin(an*3.+1.)+.07*sin(an*7.+.4)+.04*sin(an*13.)), ed=lim-rr; if(ed<0.) discard; vec2 dr=vP/max(rr,1e-3); float til=smoothstep(.055,0.,ed)*1.1, rip=.10*uS*sin(rr*34.-uT*13.); vec3 wn=normalize(vec3(dr.x*(til+rip),1.,-dr.y*(til+rip))); normal=normalize((viewMatrix*vec4(wn,0.)).xyz);`); }; pm.customProgramCacheKey = () => 'genso-pool';
  const pool = new T.Mesh(new T.CircleGeometry(1.5, 72), pm); pool.rotation.x = -PI / 2; pool.position.y = -BY + .034; pool.receiveShadow = true; pool.visible = false; extra.add(pool);
  const lamp = new T.PointLight(0xffffff, 0, 5.5, 1.8); lamp.position.set(0, .62, 0);

  /* ── 対策の道具: 鋼の輪、撞木の布、梁の補強 ── */
  const steel = std({ name: '鋼', color: 0x8d939b, metalness: .95, roughness: .32 }), hoops = [.265, .655, 1.112].map(y => { const p = bell.userData.surf(0, y, .012), m = new T.Mesh(new T.TorusGeometry(Math.hypot(p.x, p.z), .0095, 10, 120), steel); m.rotation.x = PI / 2; m.scale.z = 2.2; m.position.y = p.y; m.castShadow = true; m.visible = false; m.name = '締め輪'; extra.add(m); return m; });
  const wrap = new T.Mesh(new T.CylinderGeometry(.116, .112, .17, 40, 1), std({ name: '布', color: 0xd9d2c0, roughness: .95 })); wrap.rotation.z = PI / 2; wrap.position.set(.742, 1.125, 0); wrap.castShadow = true; wrap.visible = false; wrap.name = '撞木の布';
  const brace = new T.Group(); brace.name = '梁の補強'; brace.visible = false; for (const e of [-1, 1]) { const m = new T.Mesh(new T.BoxGeometry(.022, .30, 3.0), steel); m.position.set(e * .19, 2.665, 0); m.castShadow = true; brace.add(m); }

  let cur = null, active = false, cutT = 9, cutD = .7, hit = 99, melt = -1, meltIn = 0, dec = 0, decTo = 0, decK = 2.6, sk = 0, skTo = 0, brk = false, drop = 0, cs = 1, rw = null, lampI = 0, pend = null, fire = 0, fireTo = 0, lit = false, age = 0, surge = 0, dropV = -1, sq = 0, sqTo = 0, hot = 0, hotTo = 0, flash = 0, pa = 0, busy = 0, gone = false, goneK = 2.2, I = 0;
  const Y0 = bell.position.y, DROP = BY - .035, TOP = BY + 1.72, hotC = C('#000'), lampC = C('#fff'), feedC = C('#fff'), lc = C('#fff'), G = u.uGlow.value, glowT = C('#000'), fireC = C('#fff');
  const setP = (s, e, off) => { const there = e && !off, body = there && (e.state === 'liquid' || e.state === 'solid' && !e.ice && !e.glass); u['uCol' + s].value.set(e ? e.color : '#888'); u['uP' + s].value.set(e?.metal ?? 1, e?.rough ?? .3, body ? 1 : 0, e?.state === 'liquid' ? 1 : 0); u['uK' + s].value = !there ? 0 : e.state === 'gas' ? .45 : e.ice ? 2 : e.glass ? 1 : e.shell ? 3 : 0; };
  const pour = () => { melt = 0; meltIn = 0; pu.mode.value = 1; pu.t.value = 0; pu.col.value.set(cur.color); pm.color.set(cur.color); pm.metalness = cur.metal; pm.emissive.set(cur.hot ? C('#000').setRGB(...cur.hot) : '#000'); pm.emissiveIntensity = 1.2; du.uR.value = 0; pool.visible = true; busy = 4; };
  const enable = b => { active = b; extra.visible = b; src.forEach((o, i) => { o.material = b ? mats.get(old[i]) : old[i]; o.customDepthMaterial = b ? depth : undefined; }); lamp.intensity = lampI = 0; u.uMelt.value = u.uSq.value = sq = sqTo = fire = fireTo = surge = 0; melt = -1; boom = 0; brk = lit = gone = false; rw = pend = null; split(false); chips.visible = false; u.uCrt.value.set(.05, .01, 0, 0); u.uCk.value.set(0, 0); pool.visible = false; pu.mode.value = 0; if (!b) { cur = null; wrap.visible = brace.visible = false; bell.position.y = Y0; drop = 0; dropV = -1; } busy = .2; };
  const apply = p => { pu.mode.value = p.mode; pu.soft.value = p.soft; pu.col.value.copy(p.col); pa = p.pa; };
  const rewound = () => { if (!rw) return; if (rw.melt) { u.uMelt.value = 0; pool.visible = false; } if (rw.brk) split(false); chips.visible = false; sq = drop = 0; rw = null; };
  const ignite = () => { lit = true; const b = cur.burn; if (fire < .05) fu.col.value.set(b.c); fireC.set(b.c); fireTo = b.k; if (cur.fx !== 'evap') { skTo = max(skTo, .8); decTo = b.eat; decK = .10; } glowT.copy(fireC); G.copy(fireC); onFire?.(b.k); };
  // 次の鐘へ。砕けたかけら、落ちた鐘、流れた液体は、来た道をたどって元の形に戻り、そのあいだに下から上へ次の素材に変わる。e は fate.js の raw か fixed
  const set = (e, d = .7) => {
    const back = { melt: min(2, u.uMelt.value), brk: sh.live ? sh.head : 0, chip: chips.visible ? min(1.2, hu.q.value) : 0, sq, drop, R: pool.visible ? du.uR.value : 0 }; rw = back.melt || back.brk || back.chip || sq || drop || back.R ? back : null; prev = cur; setP('A', cur || e, gone || !cur); u.uDecA.value = u.uDecB.value; u.uDecB.value = 0; if (u.uDecA.value > .9) u.uPA.value.z = 0;
    u.uStA.value.copy(u.uStB.value); u.uSk.value.set(u.uSk.value.y, 0, u.uSk.value.w, .85); brk = false; u.uCrt.value.z = u.uCrt.value.w; u.uCrt.value.w = 0; u.uCk.value.set(u.uCk.value.y, 0); dropV = -1; sqTo = 0; meltIn = 0; cs = 1; boom = 0; fireTo = 0; lit = false; age = 0; decK = 2.6; flash = 0;
    setP('B', e); cur = e; melt = -1; gone = false; dec = decTo = 0; hit = 99; cutT = 0; cutD = max(.05, d); u.uCut.value = 0; busy = d + .2;
    sk = skTo = e.ice ? 0 : e.frost || 0; u.uSk.value.y = sk; if (sk) { u.uSk.value.w = .6; u.uStB.value.set('#e6eef6'); } else u.uStB.value.set(e.tint || '#000');
    u.uHotA.value.copy(u.uHot.value); hot = 0; hotTo = e.hot && e.fx !== 'crit' ? min(.85, e.hotK) : 0; hotC.setRGB(...(e.hot || [0, 0, 0]));
    glowT.set(e.glow || (e.half ? '#9fd0ff' : '#000')); if (I < .02) G.copy(glowT); const steam = e.hot && e.fx !== 'crit', p = { mode: steam ? 4 : e.half ? 2 : 0, soft: steam ? 1 : 0, col: C(steam ? '#dfe6ee' : e.half ? '#a9d4ff' : '#fff'), pa: steam ? .22 : e.half ? min(.30, max(.012, .34 - e.logHalf * .019)) : 0 };
    if (e.feed) { const c = C(e.glow || '#ffb765'); if (!e.glow) c.lerp(C('#8fb8ff'), e.feed); feedC.copy(c); p.mode = 7; p.col = c; p.pa = .16 + .34 * e.feed; }
    if (pu.mode.value) pend = p; else { apply(p); pu.fade.value = 0; } };
  const burst = (mode, col, soft = 0) => { pend = null; pu.fade.value = 1; pu.mode.value = mode; pu.t.value = 0; pu.col.value.set(col); pu.soft.value = soft; };
  const strike = (power = 1, quick = false) => {               // power: 撞く勢い。1 が軽く押したとき。quick: 早送りや連打の途中
    cutT = cutD; hit = 0; busy = .5; rewound(); if (!cur) return; if (pend) { apply(pend); pend = null; } pu.fade.value = 1; G.copy(glowT); if (cur.burn) { surge = 1; if (lit) onFire?.(.5); else ignite(); } const x = cur.fx, tint = cur.tint || '#888';
    if (x === 'flow') pour(); else if (x === 'thaw') meltIn = 1.5; else if (x === 'melt') meltIn = .5;
    else if (x === 'scatter') { gone = true; goneK = 0; burst(3, cur.glow); pu.spr.value = .9; busy = 1; }
    else if (x === 'shatter' || x === 'chip') {                // 割れる: 計算した力と粘りから、かけらの大きさ、速さ、欠ける範囲を決める
      const b = cur.brk, pw = min(1.35, max(.8, power)), X = b.X * pw; busy = 2; brk = true; u.uFr.value.set(...b.face); const run = X > 1;
      if (b.whole || run) { split(true); const R = .05 + .05 * X; sh.start({ size: d => b.size(d, pw), out: d => b.out(d, pw), push: .9, rho: cur.rho * 1000, e: b.bounce, vBreak: b.vBreak, pick: b.whole ? c => !c.top : c => c.d < R || run && b.face[0] < 2 && c.c[0] > 0 && c.c[1] < .40 && abs(c.c[2] + .03) < .035 + .16 * (.40 - c.c[1]) }); }
      if (!b.whole) { u.uCrt.value.set(min(.10, .026 + .06 * X), .004 + .010 * min(1.4, X), 0, run ? 0 : 1); u.uCk.value.y = 1; crackMap(X, run ? .07 : .03 + .05 * X); }
      spray(b, pw, b.whole ? min(NC, Math.round(260 + 26 / max(.02, b.size(.3, pw)))) : Math.round(60 + 260 * min(1.6, X)), b.whole ? 0 : min(.12, .03 + .06 * X));
      if (cur.Z === 53) burst(3, tint); else if (cur.Z === 15) burst(5, tint); else if (b.soft && b.whole) burst(6, cur.color); pu.spr.value = cur.Z === 53 ? 1.2 : .12; }
    else if (x === 'tear') { dropV = 0; busy = 2; }
    else if (x === 'creep') { sqTo = -cur.sag; busy = 4; }
    else if (x === 'heavy') { dropV = -1; drop = 0; sqTo = 0; busy = 1; }
    else if (x === 'burn') { burst(5, cur.burn.c); }
    else if (x === 'tarnish') { skTo = cur.amt; busy = .5; }
    else if (x === 'bubble') { skTo = cur.amt; burst(4, '#e8eef4', 1); pa = .16; }
    else if (x === 'spark') { skTo = cur.amt; burst(5, '#ffb24a'); }
    else if (x === 'crumble' || x === 'dust') { skTo = .95; decTo = cur.amt; decK = .35 + cur.amt * 1.6; u.uGlow.value.set('#000'); burst(6, tint); pu.spr.value = 3.2; busy = 4.5; }
    else if (x === 'crit') { flash = 1; hotTo = 1.6; lampC.set('#5aa0ff'); burst(4, '#8fc4ff', 0); pa = .10; boom = still ? .5 : quick ? .05 : .42; }        // 青い光のあと、boom 秒で爆発する（barrier.js）
    else if (x === 'evap') { goneK = 11; decTo = 1.1; burst(3, '#ffd9a0'); pu.spr.value = .35; u.uGlow.value.set('#ffc98a'); hotC.setRGB(1, .8, .5); hotTo = 2; gone = true; busy = 3; if (cur.burn) { fireTo = 0; surge = 1.6; } }
    else if (cur.vanish) { const k = (1.2 - cur.logHalf) / 4.36; goneK = 2.2 * 11 ** k; decTo = 1.1; pu.mode.value = 3; pu.t.value = 0; pu.spr.value = 2.2 / goneK; pu.col.value.set(cur.glow || '#ffd9a0').lerp(C('#bcd4ff'), cur.glow ? 0 : k); u.uGlow.value.set(cur.glow || '#ffb765').lerp(C('#9cc0ff'), cur.glow ? 0 : k); gone = true; busy = 3; }   // 半減期が短いほど速く消える
    else if (x === 'decay') { decTo = min(.50, max(.13, .56 - cur.logHalf * .024)); busy = 2; }          // 半減期が短いほど大きく欠ける
    glowT.copy(G);
  };
  const update = (dt, now, hpx, lx = 9, lv = 0) => {           // lx, lv: 撞木の先の位置と速さ
    if (!active) return false; bell.updateWorldMatrix(true, false); u.uBI.value.copy(bell.matrixWorld).invert(); u.uBI.value.elements[13] += BY; u.uT.value = pu.now.value = now; pu.h.value = hpx; pu.t.value += dt; hit += dt; busy -= dt;
    if (cutT < cutD) { cutT += dt * cs; const k = min(1, cutT / cutD), f = 1 - k * k * (3 - 2 * k); if (rw) { if (rw.melt) u.uMelt.value = rw.melt * f + 1e-3; if (rw.brk) sh.play(rw.brk * f); if (rw.chip) hu.q.value = rw.chip * f; if (rw.R) { du.uR.value = rw.R * f; du.uS.value = .6; } sq = rw.sq * f; drop = rw.drop * f; if (k >= 1) rewound(); } u.uCut.value = k >= 1 ? 9 : BY - .1 + (TOP - BY + .2) * k; } else u.uCut.value = 9;
    if (meltIn > 0 && (meltIn -= dt) <= 0) pour();
    if (brk) { if (sh.step(dt, lx, lv)) busy = max(busy, .1); hu.q.value += dt; }
    if (boom > 0 && (boom -= dt) <= 0) { flash = 0; gone = true; goneK = 16; decTo = 1.1; hotTo = 3; hotC.setRGB(1, .9, .8); glowT.set('#fff1d8'); busy = 3; pu.mode.value = 0; onBoom?.(cur); }
    if (dropV >= 0 && hit > cur.tearAt && drop < DROP) { dropV += 9.81 * dt; drop = min(DROP, drop + dropV * dt); if (drop >= DROP) { sqTo = cur.flat; busy = 2; surge = 1.5; burst(4, cur.burn.c, 0); pa = .3; onThud?.(cur); } }
    bell.position.y = Y0 - drop; u.uFl.value = .035 + drop; pu.fl.value = -BY + .045 + drop;
    if (!rw && sq !== sqTo) { sq += (sqTo - sq) * (1 - Math.exp(-dt * (sqTo > 0 ? 9 : .9))); if (abs(sq - sqTo) < .002) sq = sqTo; } u.uSq.value = sq;
    sk += (skTo - sk) * (1 - Math.exp(-dt * .9)); u.uSk.value.y = sk; hot += (hotTo - hot) * (1 - Math.exp(-dt * (gone ? 9 : 1.4))); u.uHot.value.copy(hotC).multiplyScalar(hot * .95); u.uHotA.value.multiplyScalar(Math.exp(-dt * 3)); G.lerp(glowT, 1 - Math.exp(-dt * 7));
    if (cur?.burn && !lit && !gone && cutT >= cutD && (age += dt) > cur.burn.at) ignite(); surge *= Math.exp(-dt * 1.3); fire += (fireTo - fire) * (1 - Math.exp(-dt * (fireTo > fire ? 2 + 5 * fireTo : 3.2))); fu.k.value = fire * (1 + .7 * surge) + (cur?.fx === 'evap' ? .5 * surge * (gone ? 1 : 0) : 0); fu.col.value.lerp(fireC, 1 - Math.exp(-dt * 6)); fires.forEach(m => m.visible = fu.k.value > .012); if (fire > .05 && (now * 3 | 0) !== ((now - dt) * 3 | 0)) busy = max(busy, .01);
    hoops.forEach(m => m.visible = !!(u.uCut.value > BY + m.position.y ? cur : prev)?.hoop); { const e = 1 - Math.exp(-dt * 9), g = (m, on) => { m.userData.k = (m.userData.k || 0) + ((on ? 1 : 0) - (m.userData.k || 0)) * e; m.visible = m.userData.k > .02; return m.userData.k; }; wrap.scale.setScalar(.8 + .2 * g(wrap, cur?.hoop)); brace.scale.x = .7 + .3 * g(brace, cur?.beam); }
    if (melt >= 0) { melt += dt; u.uMelt.value = melt + 1e-3; if (melt > 2.8) u.uPB.value.z = 0; const k = min(1, max(0, (melt - .35) / 1.9)); du.uR.value = 1.42 * (1 - (1 - k) ** 2.2); du.uS.value = Math.exp(-max(0, melt - .6) * .9); }
    else if (pool.visible && !rw) { du.uR.value -= dt * 1.6; if (du.uR.value <= 0) pool.visible = false; }
    if (decTo) { dec += (decTo - dec) * (1 - Math.exp(-dt * (gone ? goneK : decK))); if (gone && dec > 1) u.uPB.value.z = 0; u.uDecB.value = dec; }
    const gas = !!cur && (cur.state === 'gas' || cur.ice || cur.glass), lost = gas && gone; I += ((gas && !lost ? 1 : 0) - I) * (1 - Math.exp(-dt * (lost ? 3.2 : 5))); u.uI.value = I * (.92 + .08 * sin(now * 23) * sin(now * 7.3)) * (1 + 2.0 * Math.exp(-hit * 3.2));
    pu.rate.value = pa * (pu.mode.value === 4 ? 1 : 1 + 2.5 * Math.exp(-hit * 1.6)) * (cutT >= cutD || pend ? 1 : 0); if (pend) { if ((pu.fade.value -= dt * cs / .22) <= 0) { apply(pend); pend = null; pu.fade.value = 0; } } else if (cutT >= cutD) pu.fade.value = min(1, pu.fade.value + dt / .35); pts.visible = pu.mode.value > 0; plasma.visible = I > .01; for (const g of glass) g.visible = u.uKA.value + u.uKB.value > 0;
    let li = 0;                                                // 明かり: つくときはすぐ、消えるときはなだらかに
    if (flash) { lc.copy(lampC); li = (60 * Math.exp(-hit * 1.6) + 5) * (cur.pow || 1); } else if (cur?.feed) { lc.copy(feedC); li = (1.2 + 26 * Math.exp(-hit * (1.1 + 3 * cur.feed))) * min(1, cutT / cutD); } else if (gas) { lc.set(cur.glow); li = u.uI.value * 5.5; } else if (gone) { lc.copy(G); li = 9 * (cur.pow || 1) ** 2 * Math.exp(-hit * 1.1) * min(1, hit * 6); } else if (hot > .05) { lc.set('#ff7a3a'); li = hot * 7; }
    if (fu.k.value > .03) { const k = 17 * min(1.5, fu.k.value) * (.84 + .16 * sin(now * 19) * sin(now * 11.3)); if (k > li) { li = k; lc.copy(fu.col.value); } }
    if (glare && glare.i > li) { li = glare.i; lc.copy(glare.c); lamp.distance = 9; } else lamp.distance = 5.5;       // 爆発の明かり
    const e1 = 1 - Math.exp(-dt * 9); lamp.color.lerp(lc, li > lampI ? 1 - Math.exp(-dt * 30) : e1); lampI = li > lampI ? li : lampI + (li - lampI) * e1; lamp.intensity = lampI;
    return busy > 0 || melt >= 0 && melt < 3; };
  let onThud = null, onFire = null, onBoom = null, prev = null, boom = 0, glare = null;
  extra.add(lamp); bell.add(extra);
  return { enable, set, strike, update, lamp, wrap, brace, set onThud(f) { onThud = f; }, set onFire(f) { onFire = f; }, set onBoom(f) { onBoom = f; }, set onHit(f) { sh.onHit = f; }, set glare(g) { glare = g; }, chips, shards: sh, warm: b => { sh.G.visible = chips.visible = b; chG.instanceCount = b ? 1 : 0; fires.forEach(m => m.visible = b); pool.visible = b; for (const g of glass) g.visible = b; plasma.visible = pts.visible = b; }, hurry: s => { const r = cutD - cutT; if (r > s) cs = max(cs, r / max(.03, s)); }, get mass() { return !cur || gone || rw || melt >= 0 || dropV >= 0 || brk && cur.brk.whole ? 0 : cur.mass; }, get gone() { return gone; }, u };
};
