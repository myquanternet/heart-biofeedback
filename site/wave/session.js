// The guided part: live heartbeat follower, sounds, live readings for guidance, and a minute-by-minute look at the session
window.Session = (() => {
  const FS = 60, LATE = 0.095; // the filters show a beat this many seconds after it happened
  const filt = (high, fc) => {
    const w = 2 * Math.PI * fc / FS, c = Math.cos(w), al = Math.sin(w) / 1.4142, a0 = 1 + al;
    const b1 = (high ? -(1 + c) : 1 - c) / a0, b0 = Math.abs(b1) / 2, a1 = -2 * c / a0, a2 = (1 - al) / a0;
    let x1 = null, x2, y1 = 0, y2 = 0;
    return v => {
      if (x1 === null) x1 = x2 = high ? v : 0;
      const o = b0 * v + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = v; y2 = y1; y1 = o; return o;
    };
  };
  const median = a => a.slice().sort((p, q) => p - q)[a.length >> 1];
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length;

  // Follows the heart from one or two motion sensors (ks: first column of each). After every beat it tells how long
  // until the next one. A beat too faint to see is filled in from the rhythm, so the sound stays steady, and every
  // real beat that is seen corrects the rhythm.
  function Follower(ks, onBeat) {
    const S = ks.map(k => ({ k, hp: [0, 1, 2].map(() => [filt(true, 4), filt(true, 4), filt(false, 20)]), lp: filt(false, 6), slow: 0, e: [], q: 0 }));
    let E = S[0].e, on = S[0]; const beats = [], high = [], gaps = [], refs = [], hist = [];
    let t0 = null, prev = null, n = 0, T = 0, last = 0, real = false, pred = 0, r = 0, weak = 0, miss = 0;
    function repeat(e, sec) {
      const N = Math.round(sec * FS), a = n - N; if (a < FS) return null;
      let m = 0, v = 0; for (let i = a; i < n; i++) m += e[i] / N; for (let i = a; i < n; i++) v += (e[i] - m) ** 2;
      if (!v) return null;
      const lo = 28, hi = 90, ac = [], pk = [];
      for (let L = lo - 1; L <= hi + 1; L++) { let s = 0; for (let i = a; i < n - L; i++) s += (e[i] - m) * (e[i + L] - m); ac[L] = s / v * N / (N - L); }
      for (let L = lo; L <= hi; L++) if (ac[L] > ac[L - 1] && ac[L] >= ac[L + 1]) pk.push(L);
      if (!pk.length) return null;
      const top = Math.max(...pk.map(L => ac[L])), L = pk.find(p => ac[p] >= 0.8 * top);
      return { T: L / FS, r: ac[L] };
    }
    // the pulse speeds up and slows down with the breath (cycle, in seconds): fit that rhythm to the last real beats, then look one beat ahead
    function coming() {
      const near = hist.filter(h => Math.abs(h[1] / T - 1) < 0.3); if (near.length < 10) return last + T;
      const w = 2 * Math.PI / me.cycle, A = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
      for (const [t, g] of near) { const u = [1, Math.cos(w * t), Math.sin(w * t)], q = Math.exp((t - last) / 12); for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) A[i][j] += q * u[i] * u[j]; A[i][3] += q * u[i] * g; } }
      for (let i = 1; i < 3; i++) A[i][i] += 0.3;
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let c = i; c < 4; c++) A[j][c] -= f * A[i][c]; }
      const t = last + T, g = A[0][3] / A[0][0] + A[1][3] / A[1][1] * Math.cos(w * t) + A[2][3] / A[2][2] * Math.sin(w * t);
      return last + Math.min(1.25 * T, Math.max(0.75 * T, g));
    }
    function tick() {
      if (n % 30 === 0) {
        // listen to the sensor that shows the clearer rhythm, and change over only when the other is plainly better
        for (const s of S) { const f = repeat(s.e, 5); s.q += ((f ? Math.max(0, f.r) : 0) - s.q) * 0.2; }
        const top = S.reduce((a, b) => b.q > a.q ? b : a); if (top.q > on.q + (T ? 0.12 : 0.02)) { on = top; E = on.e; }
        const f = repeat(E, 5); r = f ? f.r : 0;
        if (f && r > 0.3) { refs.push(f.T); if (refs.length > 7) refs.shift(); } else if (!T) refs.length = 0;
        const steady = refs.length > 5 && refs.every(x => Math.abs(x / median(refs) - 1) < 0.15);
        if (!T && f && r > 0.35 && steady) {
          const P = Math.round(f.T * FS); let v = -1;
          for (let i = n - P; i < n; i++) if (E[i] > v) { v = E[i]; last = i / FS; }
          T = f.T; high.length = gaps.length = hist.length = 0; high.push(v); weak = miss = 0; real = true; pred = last + T;
        } else if (T) { weak = r < 0.15 ? weak + 1 : 0; if (weak > 12) T = 0; }
      }
      const W = 0.22 * T;
      if (!T || (n - 2) / FS < pred + W) return;
      // the moment of the expected beat has passed: take the real beat if one is there, otherwise keep the rhythm
      const a = Math.max(1, Math.round((pred - W) * FS)), b = Math.min(n - 2, Math.round((pred + W) * FS));
      let best = -1, at = 0, m = 0, c = 0;
      for (let i = a; i <= b; i++) if (E[i] > E[i - 1] && E[i] >= E[i + 1]) { const s = E[i] * (1 - 0.3 * Math.abs(i / FS - pred) / W); if (s > best) { best = s; at = i; } }
      for (let i = Math.max(0, Math.round((pred - T / 2) * FS)); i < n; i++) { m += E[i]; c++; }
      // a beat rings on for a moment: go back to its first strong bump, so the sound falls on the beat and not after it
      for (let i = at - 1; i > Math.max(1, at - 9); i--) if (E[i] > E[i - 1] && E[i] >= E[i + 1] && E[i] > 0.8 * E[at]) at = i;
      if (at && E[at] > 0.45 * median(high) && E[at] > 1.5 * m / c) {
        const y0 = E[at - 1], y1 = E[at], y2 = E[at + 1], t = (at + 0.5 * (y0 - y2) / (y0 - 2 * y1 + y2)) / FS;
        if (real) { gaps.push(t - last); if (gaps.length > 5) gaps.shift(); hist.push([t, t - last]); if (hist.length > 24) hist.shift(); }
        high.push(y1); if (high.length > 9) high.shift();
        last = t; real = true; miss = 0;
      } else { last = pred; real = false; if (++miss > 6) { T = 0; refs.length = 0; return; } }
      beats.push({ t: last, real });
      const ref = median(refs); if (gaps.length > 2) T = Math.min(1.25 * ref, Math.max(0.8 * ref, median(gaps)));
      pred = coming();
      if (onBeat) onBeat(pred - LATE - n / FS, T, real);
    }
    const me = {
      cycle: 10,
      push(row) {
        if (t0 === null) t0 = row[0];
        const t = (row[0] - t0) / 1000;
        if (prev) while (n / FS <= t) {
          const pt = (prev[0] - t0) / 1000, f = Math.min(1, Math.max(0, (n / FS - pt) / Math.max(1e-6, t - pt)));
          for (const s of S) {
            let e = 0; for (let i = 0; i < 3; i++) { let v = prev[s.k + i] + (row[s.k + i] - prev[s.k + i]) * f; for (const g of s.hp[i]) v = g(v); e += v * v; }
            e = Math.sqrt(e); s.slow += (e - s.slow) * (n < 120 ? 0.05 : 0.006);
            s.e[n] = s.slow > 1e-9 ? s.lp(Math.min(e, 5 * s.slow)) / s.slow : s.lp(0);
          }
          n++; tick();
        }
        prev = row;
      },
      get locked() { return T > 0; }, get period() { return T; }, get sensor() { return on.k; }, beats
    };
    return me;
  }

  // least squares: the weights that make the given curves add up to the last column as nearly as possible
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
  // Where in the breathing a moment falls, counted in breaths: 3.25 is a quarter of the way through the fourth breath.
  // starts: when each in-breath began; guess: how long one breath takes while there is nothing to go by yet
  function phase(starts, guess) {
    return t => {
      const n = starts.length; if (!n) return t / guess;
      let i = n - 1; while (i > 0 && starts[i] > t) i--;
      return i + (t - starts[i]) / (i < n - 1 ? starts[i + 1] - starts[i] : i ? starts[i] - starts[i - 1] : guess);
    };
  }
  // The breath, counted in heartbeats: about ten seconds unless goal says otherwise, four parts in and six parts out. beat() is told of every
  // heartbeat just before it happens; tick() keeps counting at the last pace when the heartbeat is lost. For every beat
  // on(turn, at, level, ease, breath, len) is called once: turn is 'in' or 'out' when the breath turns there, and level is how
  // high the wave should be one beat later; len is how many seconds this in-breath or out-breath will take. goal(at) is the length
  // of breath to aim for, in seconds.
  function Pacer(start, T, on, goal = () => 10) {
    let N = 0, inn = 0, j = 0, last = start - 0.5 * T, mean = T; const starts = [], turns = [], counts = [];
    function step(at, period) {
      T = period; last = at; let turn = null;
      if (j === 0) {
        // the length of a beat is taken over the whole breath that just ended, so the rise and fall inside a breath do not sway it
        if (starts.length) mean = (at - starts[starts.length - 1]) / N;
        const want = goal(at); if (Math.abs(N * mean - want) > 0.75) N = Math.min(16, Math.max(6, Math.round(want / mean)));
        inn = Math.round(0.4 * N); starts.push(at); counts.push(N); turn = 'in';
      } else if (j === inn) { turns.push(at); turn = 'out'; }
      const x = j < inn ? (j + 1) / inn : 1 - (j + 1 - inn) / (N - inn);
      j = (j + 1) % N;
      on(turn, at, x * x * (3 - 2 * x), 0.45 * T, starts.length - 1, (turn === 'in' ? inn : N - inn) * T);
    }
    return {
      beat(at, period) { if (at > last + 0.5 * T) step(at, period); },
      tick(now) { if (now > last + 0.6 * T) step(last + T, T); },
      starts, turns, counts, get cycle() { return N * mean; }
    };
  }
  // Resonance of heart and breath, from real beats that follow one another. It looks for the part of the pulse that
  // repeats with every breath: how far it swings (bpm, peak to trough), how much of the pulse's movement it explains
  // (steady, 0 to 1), and where in the breath the pulse is highest (peak: 0 is the start of the in-breath, 1 the
  // end of the out-breath). cycle is the length of a breath in seconds, or a function that tells where in the breathing a moment falls.
  function swing(b, cycle, need = 20) {
    let rr = []; for (let i = 1; i < b.length; i++) if (b[i].real && b[i - 1].real) rr.push([(b[i].t + b[i - 1].t) / 2, 60 / (b[i].t - b[i - 1].t)]);
    if (rr.length < need) return null;
    const m = median(rr.map(x => x[1])); const all = rr.length; rr = rr.filter(x => Math.abs(x[1] / m - 1) < 0.25);
    if (rr.length < 0.8 * all) return null;
    const where = typeof cycle === 'function' ? cycle : t => t / cycle, t0 = rr[0][0], span = rr[rr.length - 1][0] - t0 || 1, n = rr.length;
    // the slow drift of the pulse over the minute is followed by a bending line, so it does not count for or against the breath
    const slow = t => { const u = (t - t0) / span - 0.5; return [1, u, u * u, u * u * u]; }, turn = x => [Math.cos(x), Math.sin(x), Math.cos(2 * x), Math.sin(2 * x)], wave = t => turn(2 * Math.PI * where(t));
    const p = fit(rr.map(([t, y]) => [...slow(t), ...wave(t), y]));
    const at = (q, f) => q.reduce((s, v, i) => s + v * f[i], 0); let r0 = 0, r1 = 0;
    // steadiness is judged on a lightly smoothed pulse, so that one mistimed beat does not count as unsteadiness
    const soft = rr.map(([t, y], i) => [t, i && i < n - 1 ? 0.25 * rr[i - 1][1] + 0.5 * y + 0.25 * rr[i + 1][1] : y]), q0 = fit(soft.map(([t, y]) => [...slow(t), y])), q = fit(soft.map(([t, y]) => [...slow(t), ...wave(t), y]));
    for (const [t, y] of soft) { r0 += (y - at(q0, slow(t))) ** 2; r1 += (y - at(q, [...slow(t), ...wave(t)])) ** 2; }
    let lo = 1e9, hi = -1e9, peak = 0;
    for (let k = 0; k < 100; k++) { const y = at(p.slice(4), turn(2 * Math.PI * k / 100)); if (y > hi) { hi = y; peak = k / 100; } if (y < lo) lo = y; }
    const size = hi - lo, steady = r0 ? Math.max(0, 1 - (r1 / (n - 8)) / (r0 / (n - 4))) : 0;
    if (size > 30) return null; // no pulse swings that far with a breath: the beats were misread
    return { bpm: mean(rr.map(x => x[1])), swing: size, steady, peak, score: 100 * (1 - Math.exp(-size / 8)) * Math.min(1, Math.max(0, (steady - 0.3) / 0.5)) };
  }

  // After the session: every beat is laid over the average of all beats and moved to where it fits best. The live follower
  // times a beat by its strongest bump, and a beat often has two bumps close together; the fit times all beats alike.
  // A beat that does not look like the others is no longer counted as seen.
  function refine(rows, beats, k, need = 40) {
    const F = 240, t0 = rows[0][0], N = Math.floor((rows[rows.length - 1][0] - t0) / 1000 * F), seen = beats.filter(b => b.real);
    if (seen.length < need) return beats;
    const pass = (high, fc, x) => { // the same filter run forwards and backwards, so nothing is delayed
      const w = 2 * Math.PI * fc / F, c = Math.cos(w), al = Math.sin(w) / 1.4142, a0 = 1 + al, b1 = (high ? -(1 + c) : 1 - c) / a0, b0 = Math.abs(b1) / 2, a1 = -2 * c / a0, a2 = (1 - al) / a0;
      for (let turn = 0; turn < 2; turn++) {
        let x1 = x[0], x2 = x[0], y1 = high ? 0 : x[0], y2 = y1;
        for (let i = 0; i < x.length; i++) { const o = b0 * x[i] + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = o; x[i] = o; }
        x.reverse();
      }
      return x;
    };
    const Y = [0, 1, 2].map(c => { // the three directions of the sensor on an even grid, kept between 5 and 22 Hz
      const x = new Float64Array(N); let j = 0;
      for (let i = 0; i < N; i++) { const t = t0 + i * 1000 / F; while (j < rows.length - 2 && rows[j + 1][0] < t) j++; const a = rows[j], b = rows[j + 1]; x[i] = a[k + c] + (b[k + c] - a[k + c]) * Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0] || 1))); }
      return pass(false, 22, pass(true, 5, x));
    });
    const A = Math.round(0.12 * F), W = Math.round(0.42 * F), L = Math.round(0.07 * F), at = seen.map(b => (b.t - LATE) * F), fits = at.map(() => 0);
    for (let round = 0; round < 4; round++) {
      const tpl = [0, 1, 2].map(() => new Float64Array(W)); let e = 0;
      for (const p of at) { const i = Math.round(p) - A; if (i - L >= 0 && i + W + L < N) for (let c = 0; c < 3; c++) for (let q = 0; q < W; q++) tpl[c][q] += Y[c][i + q]; }
      for (let c = 0; c < 3; c++) for (let q = 0; q < W; q++) e += tpl[c][q] ** 2;
      at.forEach((p, n) => {
        const i = Math.round(p) - A; if (i - L < 0 || i + W + L >= N) return;
        const cc = [];
        for (let l = -L; l <= L; l++) { let s = 0, w = 0; for (let c = 0; c < 3; c++) for (let q = 0; q < W; q++) { const v = Y[c][i + l + q]; s += v * tpl[c][q]; w += v * v; } cc.push(s / Math.sqrt(e * w + 1e-18)); }
        let b = 1; for (let q = 1; q < cc.length - 1; q++) if (cc[q] > cc[b]) b = q;
        const bend = cc[b - 1] - 2 * cc[b] + cc[b + 1];
        at[n] = i + A + b - L + (bend < 0 ? 0.5 * (cc[b - 1] - cc[b + 1]) / bend : 0); fits[n] = cc[b];
      });
    }
    let n = 0;
    return beats.map(b => b.real ? { t: at[n] / F + LATE, real: fits[n++] >= 0.45 } : b);
  }

  // The same finer timing during the session, for the last stretch of it: beats from the moment `from` on, told in seconds
  // since the row at `first`, with the rows they were felt in (and two seconds before, so that the first beat is whole).
  function recent(rows, first, beats, from, k) {
    const t0 = rows[first][0]; let i = rows.length - 1; while (i > first && rows[i - 1][0] >= t0 + (from - 2) * 1000) i--;
    const part = rows.slice(i), off = (part[0][0] - t0) / 1000, own = beats.filter(b => b.t > from);
    try { return refine(part, own.map(b => ({ t: b.t - off, real: b.real })), k, 20).map(b => ({ t: b.t + off, real: b.real })); } catch (e) { return own; }
  }

  // rows of the guided part -> one line of results per minute. ks: sensors for the heartbeat, k: sensor for the wave,
  // cycle: where in the breathing each moment falls (as for swing)
  function minutes(rows, ks, k, cycle) {
    const f = Follower(ks); for (const r of rows) f.push(r);
    let beats = f.beats; try { beats = refine(rows, f.beats, k); } catch (e) {} // if the finer timing fails, the live timing still gives a result
    const t0 = rows[0][0], N = Math.round((rows[rows.length - 1][0] - t0) / 60000), out = [];
    for (let m = 0; m < N; m++) {
      const part = rows.filter(r => r[0] >= t0 + m * 60000 && r[0] < t0 + (m + 1) * 60000); if (part.length < 1500) { out.push(null); continue; }
      const w = Wave.part(part, k), h = swing(beats.filter(b => b.t >= m * 60 && b.t < (m + 1) * 60), cycle, 30);
      out.push(h ? { bpm: h.bpm, swing: h.swing, steady: h.steady, score: h.score, peak: h.peak, smooth: w.smooth, hz: w.hz } : null);
    }
    out.beats = beats;
    return out;
  }

  // the last twenty seconds, for guidance: the wave in five-second pieces, pieces spoilt by movement, and how far the breath tilts the phone
  function live(rows, k) {
    const w = Wave.part(rows, k), lo = [9e9, 9e9], hi = [-9e9, -9e9], y = [rows[0][1], rows[0][2]];
    for (let i = 1; i < rows.length; i++) {
      const a = Math.min(1, (rows[i][0] - rows[i - 1][0]) / 500);
      for (let j = 0; j < 2; j++) { y[j] += (rows[i][j + 1] - y[j]) * a; if (rows[i][0] - rows[0][0] > 1500) { lo[j] = Math.min(lo[j], y[j]); hi[j] = Math.max(hi[j], y[j]); } }
    }
    return { list: w.list, moved: w.all - w.n, breath: Math.hypot(hi[0] - lo[0], hi[1] - lo[1]), size: w.size };
  }

  // How the breath moves the phone: the slow tilt of the chest. Gives its size, how long one breath takes and how regular it is.
  function breath(rows) {
    const y = [rows[0][1], rows[0][2]], pts = []; let next = rows[0][0] + 1500;
    for (let i = 1; i < rows.length; i++) {
      const a = Math.min(1, (rows[i][0] - rows[i - 1][0]) / 600);
      for (let j = 0; j < 2; j++) y[j] += (rows[i][j + 1] - y[j]) * a;
      if (rows[i][0] >= next) { pts.push([y[0], y[1]]); next += 200; }
    }
    const n = pts.length; if (n < 100) return { depth: 0, period: 0, r: 0 };
    // take away slow drift, then keep the direction in which the tilt is largest
    for (let j = 0; j < 2; j++) { const p = fit(pts.map((q, i) => [1, i / n - 0.5, q[j]])); pts.forEach((q, i) => { q[j] -= p[0] + p[1] * (i / n - 0.5); }); }
    let xx = 0, xy = 0, yy = 0; for (const [u, v] of pts) { xx += u * u; xy += u * v; yy += v * v; }
    const th = 0.5 * Math.atan2(2 * xy, xx - yy), z = pts.map(([u, v]) => u * Math.cos(th) + v * Math.sin(th)), sorted = z.slice().sort((p, q) => p - q);
    let v = 0, best = 0, lag = 0; for (const u of z) v += u * u;
    const ac = []; for (let L = 19; L <= 81 && L < n - 20; L++) { let s = 0; for (let i = 0; i < n - L; i++) s += z[i] * z[i + L]; ac[L] = s * n / (n - L) / (v || 1); if (ac[L] > best) best = ac[L]; }
    for (let L = 20; L < ac.length - 1; L++) if (ac[L] > ac[L - 1] && ac[L] >= ac[L + 1] && ac[L] >= 0.85 * best) { lag = L; best = ac[L]; break; } // the first strong repeat, not a multiple of it
    return { depth: sorted[Math.floor(0.95 * n)] - sorted[Math.floor(0.05 * n)], period: lag / 5, r: best };
  }

  // The sea, made as it plays, so that each wave can last as long as the heartbeats ask: noise through a filter that
  // opens as the wave rises. set(level, at, ease) moves the wave towards a level (0 to 1) from a moment on. Every change
  // is a glide from where the sound is, so nothing can click.
  function Sea(ac, to, vol) {
    const sr = ac.sampleRate, buf = ac.createBuffer(1, 6 * sr, sr), d = buf.getChannelData(0), t = ac.currentTime;
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(), deep = ac.createIIRFilter([0.02], [1, -0.98]), dg = ac.createGain(), surf = ac.createBiquadFilter(), sg = ac.createGain(), swell = ac.createGain(), g = ac.createGain();
    src.buffer = buf; src.loop = true; surf.type = 'lowpass'; surf.Q.value = -6; surf.frequency.value = 250; dg.gain.value = 1.2; sg.gain.value = 1.5; swell.gain.value = 0.02;
    src.connect(deep); deep.connect(dg); dg.connect(swell); src.connect(surf); surf.connect(sg); sg.connect(swell); swell.connect(g); g.connect(to);
    g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(vol, t, 0.3); src.start();
    return {
      set(level, at, ease) { swell.gain.setTargetAtTime(0.02 + 0.98 * level, at, ease); surf.frequency.setTargetAtTime(250 + 1100 * level, at, ease); },
      stop() { const t = ac.currentTime; g.gain.setTargetAtTime(0, t, 0.4); src.stop(t + 3); }
    };
  }
  // the heart sound of the first app: a falling low tone with a quieter overtone that a small phone speaker can still play
  function thump(ac, to, t, f, len, vol) {
    for (const [m, v, type] of [[1, 1, 'sine'], [2, 0.5, 'triangle']]) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f * m, t); o.frequency.exponentialRampToValueAtTime(f * m * 0.5, t + len);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g); g.connect(to); o.start(t); o.stop(t + len + 0.02);
    }
  }
  const beat = (ac, to, t, T, vol = 1) => { thump(ac, to, t, 120, 0.17, 0.9 * vol); thump(ac, to, t + Math.min(0.34, 0.32 * T), 160, 0.12, 0.5 * vol); };
  /* Heart rate variability (RMSSD, in ms) between two moments, in seconds from the first row: how much one gap between beats
     differs from the next. One beat timed by the wrong bump would spoil it, so the beats are timed twice, by rotation and by
     acceleration. A gap counts only if both agree within 20 ms and it lies within 15% of the gaps around it. Below 15 pairs of
     gaps, or 70% of them, the answer is null: better no number than a wrong one. */
  function hrv(rows, ks, lo, hi) {
    if (ks.length < 2) return null; // this phone gives only one of the two sensors
    const f = Follower(ks); for (const r of rows) f.push(r);
    const A = refine(rows, f.beats, 4), B = refine(rows, f.beats, 1), gaps = [];
    if (A === f.beats || B === f.beats) return null; // too few beats for the fine timing
    for (let i = 1; i < A.length; i++) if (A[i].t >= lo && A[i].t < hi) {
      const a = 1000 * (A[i].t - A[i - 1].t), b = 1000 * (B[i].t - B[i - 1].t);
      gaps.push(A[i].real && A[i - 1].real && B[i].real && B[i - 1].real && Math.abs(a - b) < 20 ? (a + b) / 2 : null);
    }
    const seen = gaps.map((g, i) => [i, g]).filter(x => x[1]), good = gaps.map(() => false), steps = []; let sum = 0, n = 0;
    seen.forEach(([i, g], j) => { good[i] = Math.abs(g / median(seen.slice(Math.max(0, j - 5), j + 6).map(x => x[1])) - 1) < 0.15; });
    for (let i = 1; i < gaps.length; i++) if (good[i] && good[i - 1]) { sum += (gaps[i] - gaps[i - 1]) ** 2; n++; steps.push(Math.abs(gaps[i] - gaps[i - 1])); }
    // a few large jumps that make up most of the figure are more likely a wrong bump than the heart
    const rms = Math.sqrt(sum / n), usual = 1.48 * median(steps);
    return n >= 15 && n >= 0.7 * (gaps.length - 1) && rms < 2 * usual ? rms : null;
  }
  /* How closely the breath went with the guide, for each minute, 0 to 100: how much of the slow tilt of the phone on the chest repeats with
     every guided breath. The clearest of the three directions counts. where: the place in the breathing at a moment, as for swing. */
  function match(rows, where) {
    const t0 = rows[0][0], at = [], sum = [[0], [0], [0]], out = [], N = Math.round((rows[rows.length - 1][0] - t0) / 60000);
    for (const r of rows) { at.push((r[0] - t0) / 1000); for (let c = 0; c < 3; c++) sum[c].push(sum[c][sum[c].length - 1] + r[c + 1]); }
    const curves = t => [0, 1, 2].flatMap(h => h ? [Math.cos(2 * Math.PI * h * where(t)), Math.sin(2 * Math.PI * h * where(t))] : []);
    for (let m = 0; m < N; m++) {
      const pts = []; let lo = 0, hi = 0;
      for (let t = m * 60 + 0.5; t < Math.min(m * 60 + 60, at[at.length - 1] - 0.5); t += 0.2) { // the mean of one second around each point
        while (at[lo] < t - 0.5) lo++; while (hi < at.length && at[hi] < t + 0.5) hi++;
        if (hi - lo > 10) { const u = (t - m * 60) / 30 - 1; pts.push([[1, u, u * u, u * u * u], curves(t), sum.map(s => (s[hi] - s[lo]) / (hi - lo))]); }
      }
      if (pts.length < 150) { out.push(null); continue; }
      const left = (c, basis) => { // what the curves leave unexplained
        const base = pts[0][2][c], p = fit(pts.map(q => [...basis(q), q[2][c] - base]));
        return pts.reduce((s, q) => s + (q[2][c] - base - basis(q).reduce((v, f, i) => v + f * p[i], 0)) ** 2, 0);
      };
      out.push(Math.round(100 * Math.max(0, ...[0, 1, 2].map(c => { const a = left(c, q => q[0]); return a ? 1 - left(c, q => [...q[0], ...q[1]]) / a : 0; }))));
    }
    return out;
  }
  return { Follower, Pacer, phase, refine, minutes, match, hrv, recent, live, swing, breath, Sea, beat };
})();
