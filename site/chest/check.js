// Can the phone's motion sensors feel the heartbeat? rows: [ms, ax, ay, az, gx, gy, gz]
window.ChestCheck = (() => {
  const FS = 60;
  function resample(rows, k) {
    const t0 = rows[0][0], n = Math.floor((rows[rows.length - 1][0] - t0) / 1000 * FS), out = new Float64Array(n);
    let j = 0;
    for (let i = 0; i < n; i++) {
      const t = t0 + i * 1000 / FS;
      while (j < rows.length - 2 && rows[j + 1][0] < t) j++;
      const a = rows[j], b = rows[j + 1], f = Math.min(1, Math.max(0, (t - a[0]) / Math.max(1e-6, b[0] - a[0])));
      out[i] = a[k] + (b[k] - a[k]) * f;
    }
    return out;
  }
  function biquad(x, type, fc) {
    const w = 2 * Math.PI * fc / FS, c = Math.cos(w), al = Math.sin(w) / 1.4142, a0 = 1 + al;
    const b1 = (type === 'hp' ? -(1 + c) : 1 - c) / a0, b0 = Math.abs(b1) / 2, a1 = -2 * c / a0, a2 = (1 - al) / a0;
    const y = new Float64Array(x.length), s = type === 'hp' ? x[0] : 0;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) {
      const v = x[i] - s, o = b0 * v + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = v; y2 = y1; y1 = o; y[i] = o;
    }
    return y;
  }
  const median = a => { const s = Array.from(a).sort((p, q) => p - q); return s[s.length >> 1] || 0; };
  // strongest repeat of the envelope between 40 and 130 beats a minute
  function repeat(e, from, to) {
    const n = to - from; let m = 0;
    for (let i = from; i < to; i++) m += e[i] / n;
    let v = 0; for (let i = from; i < to; i++) v += (e[i] - m) ** 2 / n;
    const lo = Math.round(FS * 60 / 130), hi = Math.round(FS * 60 / 40), ac = [];
    for (let L = lo - 1; L <= hi + 1; L++) {
      let s = 0; for (let i = from; i < to - L; i++) s += (e[i] - m) * (e[i + L] - m);
      ac[L] = v ? s / (n - L) / v : 0;
    }
    const peaks = [];
    for (let L = lo; L <= hi; L++) if (ac[L] > ac[L - 1] && ac[L] >= ac[L + 1]) peaks.push(L);
    if (!peaks.length) return { r: 0, bpm: 0 };
    const top = Math.max(...peaks.map(L => ac[L])), L = peaks.find(p => ac[p] >= 0.8 * top);
    return { r: ac[L], bpm: 60 * FS / L };
  }
  function sensor(rows, k) {
    const ax = [0, 1, 2].map(i => biquad(biquad(biquad(resample(rows, k + i), 'hp', 4), 'hp', 4), 'lp', 20).slice(FS));
    const n = ax[0].length, p = new Float64Array(n);
    for (let i = 0; i < n; i++) p[i] = Math.hypot(ax[0][i], ax[1][i], ax[2][i]);
    const cap = 6 * median(p) || Infinity;
    let e = p.map(v => Math.min(v, cap));
    e = biquad(biquad(e, 'lp', 4), 'hp', 0.5).slice(FS);
    const all = repeat(e, 0, e.length), third = Math.floor(e.length / 3);
    const agree = [0, 1, 2].filter(i => Math.abs(repeat(e, i * third, (i + 1) * third).bpm / all.bpm - 1) < 0.12).length;
    const best = ax.slice().sort((a, b) => median(b.map(Math.abs)) - median(a.map(Math.abs)))[0];
    const level = all.r > 0.35 && agree === 3 ? 2 : all.r > 0.22 && agree >= 2 ? 1 : 0;
    return { level, r: all.r, bpm: all.bpm, agree, size: median(p), trace: best };
  }
  function step(rows, k) {
    let m = Infinity;
    for (let i = 1; i < rows.length; i++) { const d = Math.abs(rows[i][k] - rows[i - 1][k]); if (d > 1e-9 && d < m) m = d; }
    return m;
  }
  function run(rows) {
    const secs = (rows[rows.length - 1][0] - rows[0][0]) / 1000;
    const acc = sensor(rows, 1), gyr = rows.some(r => r[4] || r[5] || r[6]) ? sensor(rows, 4) : null;
    return { acc, gyr, rate: rows.length / secs, stepA: step(rows, 3), stepG: gyr ? step(rows, 4) : null, FS };
  }
  return { run };
})();
