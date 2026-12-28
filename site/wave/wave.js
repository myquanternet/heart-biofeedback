// How smooth is the body's vibration? Compares two recordings: rows of [ms, ax, ay, az, gx, gy, gz]
window.Wave = (() => {
  const FS = 60, SEG = 5 * FS;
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
  function filter(x, high, fc) {
    const w = 2 * Math.PI * fc / FS, c = Math.cos(w), al = Math.sin(w) / 1.4142, a0 = 1 + al;
    const b1 = (high ? -(1 + c) : 1 - c) / a0, b0 = Math.abs(b1) / 2, a1 = -2 * c / a0, a2 = (1 - al) / a0;
    const y = new Float64Array(x.length), s = high ? x[0] : 0;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) {
      const v = x[i] - s, o = b0 * v + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = v; y2 = y1; y1 = o; y[i] = o;
    }
    return y;
  }
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
  const median = a => a.slice().sort((p, q) => p - q)[a.length >> 1];
  // one five-second piece: main vibration rate, and how much of the movement is that one steady wave
  function piece(ax, from, noise) {
    const lo = 3, hi = 15, df = 0.2, N = Math.round((hi - lo) / df) + 1, P = new Float64Array(N);
    for (const x of ax) for (let b = 0; b < N; b++) {
      const w = 2 * Math.PI * (lo + b * df) / FS; let re = 0, im = 0;
      for (let i = 0; i < SEG; i++) { const h = (0.5 - 0.5 * Math.cos(2 * Math.PI * i / SEG)) * x[from + i]; re += h * Math.cos(w * i); im += h * Math.sin(w * i); }
      P[b] += re * re + im * im;
    }
    let m2 = 0; for (let i = 0; i < SEG; i++) for (const x of ax) m2 += x[from + i] ** 2 / SEG;
    // take away what the sensor's own noise adds, so that a faint wave is judged by its shape and not by the noise
    const share = Math.min(0.9, noise / (m2 || 1)), all = P.reduce((s, v) => s + v, 0) || 1, floor = all * share / N;
    const total = all * (1 - share), half = 5; let best = 0, at = half;
    for (let c = half; c < N - half; c++) { let s = 0; for (let b = c - half; b <= c + half; b++) s += P[b] - floor; if (s > best) { best = s; at = c; } }
    let cen = 0; for (let b = at - half; b <= at + half; b++) cen += (P[b] - floor) * (lo + b * df) / (best || 1);
    let m1 = 0, mp = 0, w = 0;
    for (let i = 0; i + 12 <= SEG; i++) { let e = 0; for (const x of ax) for (let j = 0; j < 12; j++) e += x[from + i + j] ** 2 / 12; e = Math.max(0, e - noise); m1 += Math.sqrt(e); mp += e; w++; }
    return { smooth: Math.min(100, 100 * best / total * (m1 / w) ** 2 / (mp / w || 1)), hz: cen, size: Math.sqrt(Math.max(0, m2 - noise)), clear: m2 / noise };
  }
  // the noise a still phone gives in this band: the browser's rounding plus the sensor itself
  function noiseOf(rows, k) {
    let step = 1; for (let i = 1; i < rows.length; i++) for (let j = 0; j < 3; j++) { const d = Math.abs(rows[i][k + j] - rows[i - 1][k + j]); if (d > 1e-6 && d < step) step = d; }
    return 0.53 * (step * step / 12 + (k === 4 ? 0.0056 : 0.0001));
  }
  function part(rows, k) {
    const noise = noiseOf(rows, k), ax = [0, 1, 2].map(i => filter(filter(filter(resample(rows, k + i), true, 3), true, 3), false, 15).slice(FS));
    let ps = []; for (let f = 0; f + SEG <= ax[0].length; f += SEG) ps.push(piece(ax, f, noise));
    const all = ps.length, typical = median(ps.map(p => p.size)); ps = ps.filter(p => p.size <= 2.5 * typical); // drop pieces where the body moved
    const s = ps.map(p => p.smooth), m = mean(s);
    return { ax, all, list: s, n: ps.length, smooth: m, se: Math.sqrt(mean(s.map(v => (v - m) ** 2)) / Math.max(1, s.length - 1)), hz: median(ps.map(p => p.hz)), size: typical, clear: median(ps.map(p => p.clear)) };
  }
  function compare(first, last) {
    const A = ChestCheck.run(first), B = ChestCheck.run(last);
    // use the sensor in which the wave stands out most above its own noise
    const both = [['acc', 1], ['gyr', 4]].filter(([n]) => A[n] && B[n]).map(([name, k]) => { const a = part(first, k), b = part(last, k); return { name, a, b, clear: Math.min(a.clear, b.clear), felt: A[name].level > 0 && B[name].level > 0 }; });
    const { name, a, b, clear, felt: heart } = both.reduce((p, q) => (q.felt - p.felt || q.clear - p.clear) > 0 ? q : p), diff = b.smooth - a.smooth;
    const felt = heart && a.n >= 3 && b.n >= 3, faint = clear < 2.2;
    const sure = Math.abs(diff) > Math.max(5, 2.8 * Math.hypot(a.se, b.se));
    const axis = [0, 1, 2].sort((p, q) => mean(Array.from(b.ax[q], Math.abs)) - mean(Array.from(b.ax[p], Math.abs)))[0];
    return { felt, faint, k: name === 'gyr' ? 4 : 1, change: sure ? Math.sign(diff) : 0, name, a, b, bpmA: A[name].bpm, bpmB: B[name].bpm, traceA: a.ax[axis], traceB: b.ax[axis], FS };
  }
  return { compare, part };
})();
