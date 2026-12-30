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
      if (m.kind === 'gas') { hiss(to, t, .09, 'bandpass', 1300, 900, 1.1 * g, 1.6, 6); hiss(to, t, .13, 'lowpass', 380, 260, 1.0 * g); }               // 硝子の器を叩いた「コツ」
      if (m.kind === 'liquid') { hiss(to, t, .22, 'lowpass', 900, 200, 1.5 * g); hiss(to, t + .25, 1.7, 'bandpass', 700, 380, .5 * g, .8, 1.6); for (let i = 0; i < 26; i++) { const f = 240 + Math.random() * 620; blip(to, t + .15 + Math.random() ** 1.3 * 2.1, f, f * (1.5 + Math.random()), .05 + Math.random() * .08, .10 * g); } }
      if (m.tick) { const n = Math.round(Math.max(5, 44 - m.tick * 2.2)); for (let i = 0; i < n; i++) hiss(to, t + .12 + Math.random() ** 1.4 * 2.6, .006, 'highpass', 2200, 2200, .5, .7, 2); }   // 計数管の「チリッ」。半減期が短いほど多い
      if (m.cut) { to.gain.setValueAtTime(1, t + m.cut * .3); to.gain.exponentialRampToValueAtTime(1e-4, t + m.cut); }
      const vo = { fade: (at, tau) => { if (vo.off) return; vo.off = true; to.gain.cancelScheduledValues(at); to.gain.setTargetAtTime(0, at, tau); for (const o of oscs) try { o.stop(at + tau * 7); } catch { } setTimeout(() => to.disconnect(), (tau * 8 + .3) * 1000); } };
      voices.push(vo);
    }
  };
  return { strike, unlock: () => { init(); ac.resume?.(); }, hush: () => { if (ac) { voices.forEach(v => v.fade(ac.currentTime, .15)); voices = []; } }, set on(b) { on = b; if (out) out.gain.setTargetAtTime(b ? .9 : 0, ac.currentTime, .05); }, get on() { return on; } };
};
