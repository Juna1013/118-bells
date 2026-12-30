// 鐘の音（WebAudio 合成）: アタリ（打撃）→ オシ（中音の余韻）→ オクリ（基音のうなり）
window.makeSound = () => {
  let ac, out, on = true, voices = [];
  const init = () => {
    if (ac) return; ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = on ? .9 : 0;
    const cmp = ac.createDynamicsCompressor(); cmp.threshold.value = -10; cmp.ratio.value = 4; cmp.release.value = .4;
    const n = ac.sampleRate * 3.2, ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n, k = .5 * (1 - t) + .04; lp += k * ((Math.random() * 2 - 1) - lp); d[i] = lp * (1 - t) ** 2.6 * (i < 900 ? i / 900 : 1); } }
    const rv = ac.createConvolver(), wet = ac.createGain(); rv.buffer = ir; wet.gain.value = .55; out.connect(cmp); out.connect(rv).connect(wet).connect(cmp); cmp.connect(ac.destination);
  };
  // [比, 音量, 減衰秒, うなり幅Hz]
  const P = [[1, .50, 42, .46], [2.02, .20, 20, .8], [2.44, .34, 22, .62], [3.05, .10, 11, 1.1], [3.92, .20, 12, .95], [4.66, .10, 7, 1.6], [5.58, .12, 6, 1.4], [7.10, .075, 3.6, 2.1], [8.72, .055, 2.4, 2.6], [10.5, .040, 1.5, 3], [13.1, .028, .9, 4], [16.4, .018, .5, 5]];
  // 雑音の一打。len 秒、type/f0→f1 のフィルタ
  const hiss = (to, t, len, type, f0, f1, gain, Q = .7, pw = 5) => { const n = ac.sampleRate * len | 0, bf = ac.createBuffer(1, n, ac.sampleRate), q = bf.getChannelData(0); for (let i = 0; i < n; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / n) ** pw; const s = ac.createBufferSource(); s.buffer = bf; const lp = ac.createBiquadFilter(); lp.type = type; lp.Q.value = Q; lp.frequency.setValueAtTime(f0, t); if (f1 !== f0) lp.frequency.exponentialRampToValueAtTime(f1, t + len); const e = ac.createGain(); e.gain.value = gain; s.connect(lp).connect(e).connect(to); s.start(t); };
  const blip = (to, t, f0, f1, len, gain) => { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(gain, t + .004); e.gain.exponentialRampToValueAtTime(1e-4, t + len); o.connect(e).connect(to); o.start(t); o.stop(t + len + .02); };
  // 壊れる音など。crash 砕ける / chip 欠ける / thud 落ちる / creak 梁のきしみ / spark 火花 / boom 熱と光 / fizz 泡
  // p: 元素ごとの強さ。pitch かけらの音の高さ、n かけらの数、k 勢い
  const effect = (to, t, x, { pitch = 1, n: num = 1, k: pk = 1 } = {}) => {
    if (x === 'fire') { hiss(to, t, 1.5, 'lowpass', 260, 900, 1.3 * pk, .7, 1.7); hiss(to, t + .1, 2.6, 'bandpass', 620, 380, .5 * pk, .6, 1.2); for (let i = 0; i < 6 + 22 * pk; i++) hiss(to, t + .1 + Math.random() * 2.6, .010 + Math.random() * .014, 'highpass', 1500, 1500, .42 * pk, .7, 2); }   // 燃え上がる
    if (x === 'crash' || x === 'chip') { const n = Math.round((x === 'crash' ? 34 : 7) * num); hiss(to, t + .01, (x === 'crash' ? .5 : .12) * (.7 + .3 * pk), 'highpass', 2600 * pitch, 1500 * pitch, (x === 'crash' ? .9 : .5) * pk, .7, 3); for (let i = 0; i < n; i++) { const f = (1500 + Math.random() * 4800) * pitch, at = t + .02 + Math.random() ** 1.6 * (n > 9 ? 1.1 : .6); blip(to, at, f, f * .96, .05 + Math.random() * .12, .07 * Math.min(1.3, pk) / Math.max(1, num) ** .5); } }
    if (x === 'thud') { hiss(to, t, .45, 'lowpass', 240, 60, 3.2 * pk, .7, 3); blip(to, t, 92, 38, .38, .9 * pk); hiss(to, t + .1, 2.6, 'bandpass', 900, 420, .7, .6, 1.4); }
    if (x === 'creak') for (let i = 0; i < 16; i++) { const f = 210 + 70 * Math.sin(i * .5) + Math.random() * 22; blip(to, t + .35 + i * .045 + Math.random() * .012, f, f * .82, .05, .16); }
    if (x === 'spark') for (let i = 0; i < 22; i++) hiss(to, t + .02 + Math.random() ** 1.5 * .7, .012, 'highpass', 4200, 4200, .55, .7, 2);
    if (x === 'boom') { hiss(to, t, 1.6, 'lowpass', 520, 70, 3.0 * pk, .7, 2.4); blip(to, t, 70, 28, .9, .8 * pk); }
    if (x === 'clink') { const f = (900 + Math.random() * 1500) * pitch; blip(to, t, f, f * .985, .05 + .10 / pitch, .16 * pk); blip(to, t, f * 2.41, f * 2.38, .04, .08 * pk); hiss(to, t, .03, 'bandpass', 1900 * pitch, 900 * pitch, .55 * pk, .8, 2); }   // かけらが石の床に当たる
    if (x === 'field') { for (const [f, d] of [[110, 0], [164.8, .06], [329.6, .14], [659.3, .24]]) blip(to, t + d, f * .5, f, .5 + .9 * pk, .11); hiss(to, t, .5 + .9 * pk, 'bandpass', 300, 3600, .22, 3, 1.2); }                  // バリアが立ち上がる
    if (x === 'blast') { hiss(to, t, 3.4, 'lowpass', 340, 42, 4.6 * pk, .8, 2.0); blip(to, t, 58, 20, 1.6, 1.1 * pk); hiss(to, t + .12, 3.2, 'lowpass', 150, 90, 2.6 * pk, .7, 1.2); for (const f of [523, 784, 1318]) blip(to, t + .13, f, f * .994, 1.5, .05 * pk); }   // バリア越しの、こもった爆発と壁の響き
    if (x === 'fizz') hiss(to, t + .2, 2.4, 'highpass', 3800, 5200, .16, .7, 1.2);
  };
  // m を省くと青銅の梵鐘。m = elementTone() の戻り値。hurry: 早送り中は前の音を早めに引く
  const strike = (v, m, hurry) => {                          // v: 0..1
    if (!on) return; init(); ac.resume?.(); const t = ac.currentTime + .005, g = .30 + .70 * v;
    let to = out; if (m) {
      to = ac.createGain(); to.connect(out); const keep = hurry ? 1 : 3;
      while (voices.length > keep) voices.shift().fade(t, .12);
      if (hurry && voices.length) voices[0].fade(t, .3);
    }
    const oscs = [], f0 = m ? m.f : 108, k = m ? m.dec : 1, br = m ? m.bright : 1, ld = m ? m.loud : 1;
    if (!m || m.kind === 'bell') P.forEach(([r, a, d, b], i) => {
      if (f0 * r > 15000) return; d = Math.max(d * k, .12); const amp = a * g * ld * br ** (i * .5) * (i < 3 ? 1 : (.25 + .75 * v) ** (1 + i * .12)) * .42;
      for (const s of [-1, 1]) { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.value = f0 * r + s * b / 2; const A = amp * (s < 0 ? 1 : .55); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(A, t + (i || m ? .004 : .03)); e.gain.setTargetAtTime(0, t + .03, d / 4.6); o.connect(e).connect(to); o.start(t); o.stop(t + d * 1.3 + .1); oscs.push(o); }
    });
    if (!m || m.kind === 'bell') hiss(to, t, .16, 'lowpass', 420 + 900 * v, 420 + 900 * v, 1.3 * g * (m ? .8 : 1));
    if (m) {
      if (m.kind === 'gas') { hiss(to, t, .9, 'bandpass', 420, 1300, .8 * g, .8, 2); hiss(to, t + .05, 1.3, 'highpass', 2400, 5200, .10 * g, .7, 1.6); }               // 撞木がすり抜け、気体が散る「フワッ」
      if (m.kind === 'liquid') { hiss(to, t, .22, 'lowpass', 900, 200, 1.5 * g); hiss(to, t + .25, 1.7, 'bandpass', 700, 380, .5 * g, .8, 1.6); for (let i = 0; i < 26; i++) { const f = 240 + Math.random() * 620; blip(to, t + .15 + Math.random() ** 1.3 * 2.1, f, f * (1.5 + Math.random()), .05 + Math.random() * .08, .10 * g); } }
      if (m.tick) { const n = Math.round(Math.max(5, 44 - m.tick * 2.2)); for (let i = 0; i < n; i++) hiss(to, t + .12 + Math.random() ** 1.4 * 2.6, .006, 'highpass', 2200, 2200, .5, .7, 2); }   // 計数管の「チリッ」。半減期が短いほど多い
      if (m.fx) effect(out, t, m.fx, m.fp);
      if (m.cut) { to.gain.setValueAtTime(1, t + m.cut * .3); to.gain.exponentialRampToValueAtTime(1e-4, t + m.cut); }
      const vo = { fade: (at, tau) => { if (vo.off) return; vo.off = true; to.gain.cancelScheduledValues(at); to.gain.setTargetAtTime(0, at, tau); for (const o of oscs) try { o.stop(at + tau * 7); } catch { } setTimeout(() => to.disconnect(), (tau * 8 + .3) * 1000); } };
      voices.push(vo);
    }
  };
  return { strike, fx: (x, p) => { if (on && ac) effect(out, ac.currentTime + .005, x, p); }, unlock: () => { init(); ac.resume?.(); }, hush: () => { if (ac) { voices.forEach(v => v.fade(ac.currentTime, .15)); voices = []; } }, set on(b) { on = b; if (out) out.gain.setTargetAtTime(b ? .9 : 0, ac.currentTime, .05); }, get on() { return on; } };
};
