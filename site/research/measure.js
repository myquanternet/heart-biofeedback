/* The measurements of the research version. Everything here works on the breath that was measured (the slow tilt of the phone on
   the chest), never on the breath that was asked for, so that sessions with and without a guide are measured in the same way.
   rows: [ms, ax, ay, az, gx, gy, gz]. Times inside are seconds since rows[0]. */
window.Measure = (() => {
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
  const median = a => a.slice().sort((p, q) => p - q)[a.length >> 1];
  const FS = 10; // points a second of the breathing curve

  // a second-order filter run forwards and backwards, so that nothing is delayed
  function pass(x, high, fc, fs) {
    const w = 2 * Math.PI * fc / fs, c = Math.cos(w), al = Math.sin(w) / 1.4142, a0 = 1 + al, b1 = (high ? -(1 + c) : 1 - c) / a0, b0 = Math.abs(b1) / 2, a1 = -2 * c / a0, a2 = (1 - al) / a0;
    let y = Float64Array.from(x);
    for (let turn = 0; turn < 2; turn++) {
      let x1 = y[0], x2 = y[0], y1 = high ? 0 : y[0], y2 = y1;
      for (let i = 0; i < y.length; i++) { const o = b0 * y[i] + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = y[i]; y2 = y1; y1 = o; y[i] = o; }
      y.reverse();
    }
    return y;
  }

  /* The breath: the slow tilt of the phone, along the direction in which it is largest. Each breath is marked where the curve
     crosses its middle on the way up, the steepest and so the best timed point; between two marks time runs evenly.
     Gives starts (seconds), good (is the breath after each mark a clear one) and clear (share of the time in clear breaths). */
  function breath(rows) {
    const t0 = rows[0][0], n = Math.floor((rows[rows.length - 1][0] - t0) / 1000 * FS), sum = [[0], [0], [0]]; let lo = 0, hi = 0;
    if (n < 20 * FS) return { starts: [], good: [], clear: 0 };
    for (const r of rows) for (let c = 0; c < 3; c++) sum[c].push(sum[c][sum[c].length - 1] + r[c + 1]);
    const raw = [0, 1, 2].map(() => new Float64Array(n));
    for (let i = 0; i < n; i++) { // the mean of a fifth of a second around each point
      const t = t0 + i * 1000 / FS; while (lo < rows.length - 1 && rows[lo][0] < t - 100) lo++; while (hi < rows.length && rows[hi][0] < t + 100) hi++;
      for (let c = 0; c < 3; c++) raw[c][i] = hi > lo ? (sum[c][hi] - sum[c][lo]) / (hi - lo) : i ? raw[c][i - 1] : rows[0][c + 1];
    }
    const y = raw.map(x => pass(pass(x, false, 0.5, FS), true, 0.05, FS));
    // the main direction of the three, found by letting a vector settle on it; one big movement must not decide it, so far points are pulled in
    const size = median(Array.from(y[0], (v, i) => Math.hypot(v, y[1][i], y[2][i]))) || 1e-9, C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let i = 0; i < n; i++) { const f = Math.min(1, 3 * size / (Math.hypot(y[0][i], y[1][i], y[2][i]) || 1)); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) C[a][b] += f * f * y[a][i] * y[b][i]; }
    let v = [1, 0.9, 0.8]; for (let k = 0; k < 60; k++) { const u = C.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]), l = Math.hypot(...u) || 1; v = u.map(q => q / l); }
    const z = Float64Array.from(y[0], (q, i) => q * v[0] + y[1][i] * v[1] + y[2][i] * v[2]);
    const cross = []; let top = 0, low = 0;
    for (let i = 1; i < n; i++) {
      top = Math.max(top, z[i]); low = Math.min(low, z[i]);
      if (z[i - 1] < 0 && z[i] >= 0) { cross.push({ t: (i - 1 - z[i - 1] / (z[i] - z[i - 1])) / FS, i, low }); low = 0; top = 0; }
    }
    // how deep each breath is; a ripple much smaller than the breaths around it is not a breath of its own
    const depth = (a, b) => { let p = 0, q = 0; for (let i = a; i < b; i++) { p = Math.max(p, z[i]); q = Math.min(q, z[i]); } return Math.min(p, -q) * 2; };
    const deep = cross.slice(1).map((c, i) => depth(cross[i].i, c.i)), typical = deep.length ? median(deep) : 0;
    const starts = []; cross.forEach((c, i) => { if (!i || deep[i - 1] > 0.3 * typical) starts.push(c); });
    const good = starts.map((c, i) => { const d = starts[i + 1]; if (!d) return false; const T = d.t - c.t, h = depth(c.i, d.i); return T > 1.8 && T < 16 && h > 0.35 * typical && h < 3.5 * typical && h > 0.012; });
    let clear = 0; good.forEach((g, i) => { if (g) clear += starts[i + 1].t - starts[i].t; });
    return { starts: starts.map(c => c.t), good, clear: clear / (n / FS), depth: typical };
  }
  // where in the breathing a moment falls, counted in breaths, or null outside the clear breaths
  function where(B) {
    return t => { let i = B.starts.length - 1; while (i >= 0 && B.starts[i] > t) i--; return i < 0 || !B.good[i] ? null : i + (t - B.starts[i]) / (B.starts[i + 1] - B.starts[i]); };
  }

  /* Phase synchronization of heart and breath (CRPS): do the heartbeats keep falling on the same places of the breath?
     The breath is cut into n equal parts; if n beats a breath keep their places, all beats sit at the same point of their part.
     hold is how closely they do (0 to 1), over a window of at least 30 seconds and at least five breaths. Every n from 2 to 16 is tried.
     The time spent above LOCK, in unbroken stretches as long as a window, is the time in step (after Bartsch et al. 2007).
     Some of it always comes about by chance, more so when both rhythms are steady. So the same is done with the heartbeats moved
     in time against the breath, SHIFTS times: chance is the mean of those, and above tells whether the real one beats 95% of them.
     Only beats that were really felt count: a beat filled in from the rhythm would follow the breath by construction. */
  const LOCK = 0.6, SHIFTS = 60, STEP = 2;
  function lock(beats, B, from, to) {
    const at = where(B), len = []; B.good.forEach((g, i) => { if (g && B.starts[i] >= from && B.starts[i + 1] <= to) len.push(B.starts[i + 1] - B.starts[i]); });
    const T = beats.filter(b => b.real && b.t >= from && b.t < to).map(b => b.t); if (len.length < 5) return null;
    const win = Math.max(30, 5 * median(len)), span = to - from; if (span < 1.5 * win || T.length < 30) return null;
    const count = Math.floor((span - win) / STEP) + 1, expected = win / median(T.slice(1).map((t, i) => t - T[i]));
    function share(shift) {
      const ts = shift ? T.map(t => from + (t - from + shift) % span).sort((p, q) => p - q) : T, ph = ts.map(at), ok = [], ns = []; let seen = 0;
      const S = []; for (let n = 2; n <= 16; n++) { const re = [0], im = [0]; ph.forEach((p, i) => { re.push(re[i] + (p == null ? 0 : Math.cos(2 * Math.PI * n * p))); im.push(im[i] + (p == null ? 0 : Math.sin(2 * Math.PI * n * p))); }); S.push([re, im]); }
      const N = [0]; ph.forEach((p, i) => N.push(N[i] + (p == null ? 0 : 1)));
      let a = 0, b = 0;
      for (let w = 0; w < count; w++) {
        const s = from + w * STEP; while (a < ts.length && ts[a] < s) a++; while (b < ts.length && ts[b] < s + win) b++;
        const k = N[b] - N[a]; if (k < 0.6 * expected) { ok.push(null); ns.push(0); continue; }
        let best = 0, n = 0; S.forEach(([re, im], i) => { const h = Math.hypot(re[b] - re[a], im[b] - im[a]) / k; if (h > best) { best = h; n = i + 2; } });
        ok.push(best); ns.push(n); seen++;
      }
      if (seen < 0.5 * count) return null;
      // stretches in which one and the same number of beats a breath holds
      let held = 0, sum = 0; const tally = {};
      ok.forEach((h, i) => { if (h != null) sum += h; if (h != null && h >= LOCK) { held++; tally[ns[i]] = (tally[ns[i]] || 0) + 1; } });
      const top = Object.keys(tally).sort((p, q) => tally[q] - tally[p])[0];
      return { time: held / seen, hold: sum / seen, n: top ? +top : null };
    }
    const real = share(0); if (!real) return null;
    const by = []; for (let i = 0; i < SHIFTS; i++) { const s = share(15 + (span - 30) * (i + 0.5) / SHIFTS); if (s) by.push(s); }
    if (by.length < 0.6 * SHIFTS) return null;
    const under = by.filter(s => s.hold < real.hold).length / by.length;
    return { time: 100 * real.time, chance: 100 * mean(by.map(s => s.time)), hold: real.hold, holdChance: mean(by.map(s => s.hold)), above: under >= 0.95, rank: under, beats: real.n, window: win };
  }
  // straight solving of a small least-squares problem: the weights that bring the curves nearest to the last column
  function fit(rows) {
    const n = rows[0].length - 1, A = Array.from({ length: n }, () => new Float64Array(n + 1));
    for (const r of rows) for (let i = 0; i < n; i++) for (let j = 0; j <= n; j++) A[i][j] += r[i] * r[j];
    for (let i = 0; i < n; i++) {
      let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
      [A[i], A[p]] = [A[p], A[i]]; if (!A[i][i]) A[i][i] = 1e-12;
      for (let k = 0; k < n; k++) if (k !== i) { const f = A[k][i] / A[i][i]; for (let j = i; j <= n; j++) A[k][j] -= f * A[i][j]; }
    }
    return A.map((r, i) => r[n] / r[i]);
  }

  /* Respiratory sinus arrhythmia (RSA): how far the pulse rises and falls with each measured breath. One plain wave a breath is
     fitted, because in natural breathing there are only four or five beats a breath, too few to show more. The score is made as in
     the other versions, 100 x (1 - e^(-swing/8)) x steadiness, but against the measured breath, so it is not the same number. */
  function rsa(beats, B, from, to) {
    const at = where(B), pts = [];
    for (let i = 1; i < beats.length; i++) if (beats[i].real && beats[i - 1].real) {
      const t = (beats[i].t + beats[i - 1].t) / 2, p = t >= from && t < to ? at(t) : null; if (p != null) pts.push([t, 60 / (beats[i].t - beats[i - 1].t), p]);
    }
    if (pts.length < 20) return null;
    const m = median(pts.map(p => p[1])), ok = pts.filter(p => Math.abs(p[1] / m - 1) < 0.25); if (ok.length < 0.8 * pts.length) return null;
    const slow = t => { const u = (t - from) / (to - from) - 0.5; return [1, u, u * u, u * u * u]; }, turn = p => [Math.cos(2 * Math.PI * p), Math.sin(2 * Math.PI * p)], dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
    const q0 = fit(ok.map(([t, y]) => [...slow(t), y])), q = fit(ok.map(([t, y, p]) => [...slow(t), ...turn(p), y])); let r0 = 0, r1 = 0;
    for (const [t, y, p] of ok) { r0 += (y - dot(q0, slow(t))) ** 2; r1 += (y - dot(q, [...slow(t), ...turn(p)])) ** 2; }
    const swing = 2 * Math.hypot(q[4], q[5]), steady = r0 ? Math.max(0, 1 - (r1 / (ok.length - 6)) / (r0 / (ok.length - 4))) : 0;
    return swing > 30 ? null : { bpm: mean(ok.map(p => p[1])), swing, steady, score: 100 * (1 - Math.exp(-swing / 8)) * Math.min(1, Math.max(0, (steady - 0.3) / 0.5)) };
  }

  /* Every heartbeat of a finished session. The live follower has to decide at once and loses clear beats when the chest moves with the
     breath. Here the whole session is known: the beats it did find are averaged into a pattern, that pattern is compared with every
     moment of the session, and the row of beats is taken that fits best as a whole without sudden jumps of the rhythm. Both sensors are tried and the
     clearer one is used. fit is how much a beat looks like the pattern (0 by chance, 1 the same); below ALIKE it does not count as felt. */
  const ALIKE = 0.5;
  function find(rows, ks) {
    const fs = 120, t0 = rows[0][0], n = Math.floor((rows[rows.length - 1][0] - t0) / 1000 * fs), A = Math.round(0.12 * fs), W = Math.round(0.42 * fs); let best = null, rough = [];
    for (const k of ks) {
      const F = Session.Follower([k]); for (const r of rows) F.push(r); if (F.beats.length > rough.length) rough = F.beats;
      let seed = F.beats; try { seed = Session.refine(rows, F.beats, k); } catch (e) {} seed = seed.filter(b => b.real); if (seed.length < 20) continue;
      const gaps = []; seed.forEach((b, i) => { const d = i ? b.t - seed[i - 1].t : 0; if (d > 0.4 && d < 1.6) gaps.push(d); }); if (gaps.length < 10) continue;
      const T = median(gaps), lo = Math.round(Math.max(0.4, 0.68 * T) * fs), hi = Math.round(Math.min(1.7, 1.45 * T) * fs), cost = []; for (let L = lo; L <= hi; L++) cost[L] = 1.5 * Math.log(L / fs / T) ** 2;
      const Y = [0, 1, 2].map(c => { const x = new Float64Array(n); let j = 0; for (let i = 0; i < n; i++) { const t = t0 + i * 1000 / fs; while (j < rows.length - 2 && rows[j + 1][0] < t) j++; const a = rows[j], b = rows[j + 1]; x[i] = a[k + c] + (b[k + c] - a[k + c]) * Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0] || 1))); } return pass(pass(x, true, 5, fs), false, 22, fs); });
      const power = new Float64Array(n + 1); for (let i = 0; i < n; i++) power[i + 1] = power[i] + Y[0][i] ** 2 + Y[1][i] ** 2 + Y[2][i] ** 2;
      let list = seed.map(b => Math.round((b.t - 0.095) * fs)); // the follower shows a beat this many seconds late
      let found = []; for (let round = 0; round < 2; round++) {
        const tpl = [0, 1, 2].map(() => new Float64Array(W)); let e = 0;
        for (const at of list) { const i = at - A; if (i < 0 || i + W >= n) continue; const size = Math.sqrt(power[i + W] - power[i]) || 1; for (let c = 0; c < 3; c++) for (let q = 0; q < W; q++) tpl[c][q] += Y[c][i + q] / size; }
        for (const t of tpl) for (const v of t) e += v * v;
        const like = new Float64Array(n); for (let i = 0; i + W < n; i++) { let s = 0; for (let c = 0; c < 3; c++) { const y = Y[c], t = tpl[c]; for (let q = 0; q < W; q++) s += y[i + q] * t[q]; } like[i + A] = s / Math.sqrt(e * (power[i + W] - power[i]) + 1e-18); }
        const sum = new Float64Array(n), from = new Int32Array(n).fill(-1);
        for (let i = 0; i < n; i++) { let top = 0; for (let L = lo; L <= hi && L <= i; L++) { const v = sum[i - L] - cost[L]; if (v > top) { top = v; from[i] = i - L; } } sum[i] = top + like[i]; }
        let i = n - 1; for (let j = Math.max(0, n - hi); j < n; j++) if (sum[j] > sum[i]) i = j;
        found = []; for (; i > 0; i = from[i]) { const a = like[i - 1], b = like[i], c = like[i + 1] || 0, bend = a - 2 * b + c; found.push({ t: (i + (bend < 0 ? Math.max(-1, Math.min(1, 0.5 * (a - c) / bend)) : 0)) / fs, real: b >= ALIKE, fit: b, i }); }
        found.reverse(); list = found.filter(b => b.real).map(b => b.i); if (list.length < 20) break;
      }
      const fit = found.length ? median(found.map(b => b.fit)) : 0; if (found.length && (!best || fit > best.fit)) best = { fit, list: found.map(b => ({ t: b.t, real: b.real })) };
    }
    return best ? best.list : rough.map(b => ({ t: b.t, real: false })); // nothing clear enough: nothing counts as felt
  }

  /* The fine vibration of the chest from 1 to 20 Hz, in quarter-hertz steps, all three directions of one sensor together.
     k: first column of the sensor. Returns the power at each step, averaged over pieces of four seconds without the restless ones. */
  function spectrum(rows, k, piece = 4) {
    const fs = 60, t0 = rows[0][0], n = Math.floor((rows[rows.length - 1][0] - t0) / 1000 * fs), W = piece * fs, F = []; for (let f = 1; f <= 20; f += 0.25) F.push(f);
    if (n < 5 * W) return null;
    const ax = [0, 1, 2].map(c => { const x = new Float64Array(n); let j = 0; for (let i = 0; i < n; i++) { const t = t0 + i * 1000 / fs; while (j < rows.length - 2 && rows[j + 1][0] < t) j++; const a = rows[j], b = rows[j + 1]; x[i] = a[k + c] + (b[k + c] - a[k + c]) * Math.min(1, Math.max(0, (t - a[0]) / Math.max(1e-6, b[0] - a[0]))); } return pass(x, true, 0.8, fs); });
    // the same few hundred sines serve every piece, so they are worked out once
    const wave = F.map(f => { const c = new Float64Array(W), q = new Float64Array(W), w = 2 * Math.PI * f / fs; for (let i = 0; i < W; i++) { const h = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / W); c[i] = h * Math.cos(w * i); q[i] = h * Math.sin(w * i); } return [c, q]; }), parts = [];
    for (let s = 0; s + W <= n; s += W / 2) parts.push(wave.map(([c, q]) => { let p = 0; for (const x of ax) { let re = 0, im = 0; for (let i = 0; i < W; i++) { re += x[s + i] * c[i]; im += x[s + i] * q[i]; } p += re * re + im * im; } return p; }));
    const all = parts.map(p => p.reduce((s, v) => s + v, 0)), typical = median(all), calm = parts.filter((p, i) => all[i] < 4 * typical);
    return { hz: F, power: F.map((f, i) => mean(calm.map(p => p[i]))), kept: calm.length / parts.length };
  }
  /* Three figures around 7 Hz: share is the part of the energy between 3 and 15 Hz that lies from 6.5 to 7.5 (one twelfth, 8%, if it were
     spread evenly); over compares it with its neighbours (5 to 6 and 8 to 9 Hz); peak is where between 4 and 12 Hz the vibration is strongest. */
  function around7(S) {
    const band = (a, b) => { const v = S.power.filter((p, i) => S.hz[i] >= a && S.hz[i] <= b); return v.length ? mean(v) : 0; };
    const soft = S.power.map((p, i) => i && i < S.power.length - 1 ? (S.power[i - 1] + 2 * p + S.power[i + 1]) / 4 : p); let at = -1; S.hz.forEach((f, i) => { if (f >= 4 && f <= 12 && (at < 0 || soft[i] > soft[at])) at = i; });
    return { share: 100 * band(6.5, 7.5) / (12 * band(3, 15) || 1), over: 2 * band(6.5, 7.5) / (band(5, 6) + band(8, 9) || 1), peak: S.hz[at] };
  }

  // the middle of the strongest hump between 4 and 12 Hz
  function middle(S) {
    const at = around7(S).peak; let s = 0, w = 0; S.hz.forEach((f, i) => { if (Math.abs(f - at) <= 1) { s += f * S.power[i]; w += S.power[i]; } });
    return s / w;
  }

  /* The whole session. mark: a0 (first row used), g0 and g1 (the middle part), b0 (start of the quiet part), ks and k (sensors).
     Three parts: before, during and after. Before and after, everybody breathes as they like and nothing sounds a pace,
     so only there is synchronization the body's own in every kind of session. */
  function analyse(all, mark) {
    const rows = all.slice(mark.a0), t0 = rows[0][0], sec = i => (all[Math.min(i, all.length - 1)][0] - t0) / 1000, end = (rows[rows.length - 1][0] - t0) / 1000;
    const beats = find(rows, mark.ks);
    const B = breath(rows), r1 = v => v == null || !isFinite(v) ? null : +v.toFixed(1), r2 = v => v == null || !isFinite(v) ? null : +v.toFixed(2);
    // the first minute with a guide is left out: the breath is still settling
    const parts = { before: [0, sec(mark.a1)], during: [sec(mark.g0) + 60, sec(mark.g1)], after: [sec(mark.b0), end] }, out = {}, minutes = [], fine = [];
    for (const name in parts) {
      const [a, b] = parts[name], own = beats.filter(x => x.t >= a && x.t < b), len = [], some = []; if (b - a < 30) { out[name] = null; continue; }
      let clear = 0; B.good.forEach((g, i) => { const s = B.starts[i], e = B.starts[i + 1]; if (g && s >= a && e <= b) { len.push(e - s); clear += e - s; } });
      const n = Math.max(1, Math.floor((b - a) / 60)), step = (b - a) / n; for (let i = 0; i < n; i++) some.push(rsa(beats, B, a + i * step, a + (i + 1) * step));
      const ok = some.filter(Boolean), L = lock(beats, B, a, b), S = spectrum(rows.filter(r => r[0] >= t0 + a * 1000 && r[0] < t0 + b * 1000), mark.k), v = S && around7(S), mid = key => ok.length >= n / 2 ? median(ok.map(x => x[key])) : null;
      out[name] = {
        pulse: r1(mid('bpm')), breaths: len.length > 2 ? r1(60 / mean(len)) : null, swing: r1(mid('swing')), steady: r2(mid('steady')), rsa: mid('score') == null ? null : Math.round(mid('score')),
        crps: L && r1(L.time), crpsChance: L && r1(L.chance), hold: L && r2(L.hold), holdChance: L && r2(L.holdChance), rank: L && r2(L.rank), above: L && L.above, beatsPerBreath: L && L.beats,
        share7: v && r1(v.share), over7: v && r2(v.over), peak: v && r2(v.peak), beatsClear: own.length ? Math.round(100 * own.filter(x => x.real).length / own.length) : 0, breathClear: Math.round(100 * clear / (b - a)), spectrum: S && S.power.map(p => +(p / (S.power.reduce((s, q) => s + q, 0) || 1)).toFixed(4))
      };
    }
    // half minute by half minute: where the vibration peaks, and the pulse then. Pieces of one second are too short to show the single
    // multiples of the heartbeat, which would always look as if they moved with the pulse. If the peak is a multiple of the heartbeat it moves
    // with the pulse one to one (follow 1). If the chest or the phone has a rate of its own it stays (follow 0).
    for (let s = 0; s + 30 <= end; s += 30) {
      const p = rows.filter(r => r[0] >= t0 + s * 1000 && r[0] < t0 + (s + 30) * 1000), gaps = []; beats.forEach((x, i) => { if (i && x.real && beats[i - 1].real && x.t >= s && x.t < s + 30) gaps.push(x.t - beats[i - 1].t); });
      const S = p.length > 1200 && gaps.length > 12 ? spectrum(p, mark.k, 1) : null; if (S) fine.push([s, r1(60 / median(gaps)), r2(middle(S))]);
    }
    const x = fine.map(f => Math.log(f[1])), y = fine.map(f => Math.log(f[2])); let follow = null, unsure = null;
    if (fine.length > 7) {
      const mx = mean(x), my = mean(y), xx = x.reduce((s, v) => s + (v - mx) ** 2, 0), sd = Math.sqrt(xx / x.length), b = x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0) / (xx || 1);
      const e = Math.sqrt(x.reduce((s, v, i) => s + (y[i] - my - b * (v - mx)) ** 2, 0) / (x.length - 2) / (xx || 1)); if (sd > 0.03 && 2 * e < 0.5) follow = r2(b); unsure = r2(2 * e); // without a real change of pulse the question can't be answered
    }
    return { before: out.before, during: out.during, after: out.after, vibration: { follow, unsure, list: fine }, beats: beats.map(b => [+b.t.toFixed(3), b.real ? 1 : 0]), breathStarts: B.starts.map((t, i) => [+t.toFixed(2), B.good[i] ? 1 : 0]) };
  }
  return { beats: find, breath, where, lock, rsa, spectrum, around7, analyse, median, mean, LOCK };
})();
