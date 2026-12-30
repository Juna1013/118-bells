// 梵鐘の音（WebAudio 合成）: アタリ（打撃）→ オシ（中音の余韻）→ オクリ（基音のうなり）
window.makeSound = () => {
  let ac, out, on = true;
  const init = () => {
    if (ac) return; ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = .9;
    const cmp = ac.createDynamicsCompressor(); cmp.threshold.value = -10; cmp.ratio.value = 4; cmp.release.value = .4;
    const n = ac.sampleRate * 3.2, ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n, k = .5 * (1 - t) + .04; lp += k * ((Math.random() * 2 - 1) - lp); d[i] = lp * (1 - t) ** 2.6 * (i < 900 ? i / 900 : 1); } }
    const rv = ac.createConvolver(), wet = ac.createGain(); rv.buffer = ir; wet.gain.value = .55; out.connect(cmp); out.connect(rv).connect(wet).connect(cmp); cmp.connect(ac.destination);
  };
  // [比, 音量, 減衰秒, うなり幅Hz]
  const P = [[1, .50, 42, .46], [2.02, .20, 20, .8], [2.44, .34, 22, .62], [3.05, .10, 11, 1.1], [3.92, .20, 12, .95], [4.66, .10, 7, 1.6], [5.58, .12, 6, 1.4], [7.10, .075, 3.6, 2.1], [8.72, .055, 2.4, 2.6], [10.5, .040, 1.5, 3], [13.1, .028, .9, 4], [16.4, .018, .5, 5]];
  const strike = (v) => {                                    // v: 0..1
    if (!on) return; init(); ac.resume?.(); const t = ac.currentTime + .005, f0 = 108, g = .30 + .70 * v;
    P.forEach(([r, a, d, b], i) => { const amp = a * g * (i < 3 ? 1 : (.25 + .75 * v) ** (1 + i * .12)) * .42; for (const s of [-1, 1]) { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.value = f0 * r + s * b / 2; const A = amp * (s < 0 ? 1 : .55); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(A, t + (i ? .004 : .03)); e.gain.setTargetAtTime(0, t + .03, d / 4.6); o.connect(e).connect(out); o.start(t); o.stop(t + d * 1.3); } });
    const n = ac.sampleRate * .16 | 0, bf = ac.createBuffer(1, n, ac.sampleRate), q = bf.getChannelData(0); for (let i = 0; i < n; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 5; const s = ac.createBufferSource(); s.buffer = bf; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420 + 900 * v; const e = ac.createGain(); e.gain.value = 1.3 * g; s.connect(lp).connect(e).connect(out); s.start(t);
  };
  return { strike, unlock: () => { init(); ac.resume?.(); }, set on(b) { on = b; if (out) out.gain.setTargetAtTime(b ? .9 : 0, ac.currentTime, .05); }, get on() { return on; } };
};
