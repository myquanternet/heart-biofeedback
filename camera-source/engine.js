/* Pulse engine: mean face colour per camera frame in, heartbeats out. No DOM here. */
(function (root) {
  'use strict';

  var FS = 30;                 // uniform rate after resampling, Hz
  var WIN = 48;                // colour-projection window: 1.6 s
  var F_LO = 0.75;             // 45 bpm
  var F_HI = 3.0;              // 180 bpm
  var SPEC_N = 10 * FS;        // spectrum window: 10 s
  var SPEC_MIN = 6 * FS;       // first estimate after 6 s
  var BPM_MIN = 45, BPM_MAX = 180;
  var A_MIN = 27;              // the spectrum is looked at from 27 bpm, so a slow drift shows as a slope, not as a false peak
  var GAP_MAX = 3;             // a camera stall shorter than this is bridged, not treated as a new start
  var HIST = 16;               // rate estimates judged together: one every half second, 8 s
  var BACK = 20;               // and compared with the estimate from 10 s earlier, which shares no data with now

  // Sensitivity. Each can be overridden from config.js (HEART_CONFIG.engine).
  var DEFAULTS = {
    qLock: 0.5,                // quick lock: share of the power that sits in the pulse peak
    regLock: 5 / 6,            // quick lock: share of beats that keep a steady pace
    qSlow: 0.42,               // patient lock: mean share over 8 s ...
    slowStable: 14,            // ... while this many of the 16 rate estimates agree within 4 bpm
    slowAgree: 4,              // ... and the rate 10 s ago was within this many bpm of the rate now
    slowBackQ: 0.33,           // ... and that earlier estimate had at least this share
    slowHold: 2,               // ... for this many estimates in a row
    qKeep: 0.33,               // stay locked while the mean share over 8 s is above this
    qFree: 0.45,               // below this mean share, staying locked also needs a steady rate
    qDrop: 0.22,               // the peak counts as missing below this
    coast: 12,                 // how many half-seconds in a row the peak may be missing before letting go
    reach: 18,                 // once locked, look for the pulse only this many bpm around the rate being followed
    floorK: 0.7,               // median-to-mean factor used to estimate the noise floor
    prom: 1.6,                 // the peak must stand this many times above its surroundings on both sides
    topHalf: 6, sideNear: 14, sideFar: 26,  // what counts as the peak and as its surroundings, in bpm from the centre
    followQ: 2,                // how narrowly the beat follower listens around the found rate
    scalar: 0,                 // 1 = one brightness value per frame (fingertip on the lens), 0 = face colour
    wideBeats: 0,              // 1 = report every true beat as it is (strong signal), 0 = report the follower's beats
    demodF: 0.25               // face: how fast a change of heart rate is still followed, Hz (slower = steadier)
  };

  function makeBiquad(type, f0, q) {
    var w0 = 2 * Math.PI * f0 / FS, c = Math.cos(w0), al = Math.sin(w0) / (2 * q);
    var b0, b1, b2, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
    if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; }
    else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; }
    else { b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2; }
    return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0, z1: 0, z2: 0 };
  }
  function step(s, x) {
    var y = s.b0 * x + s.z1;
    s.z1 = s.b1 * x - s.a1 * y + s.z2;
    s.z2 = s.b2 * x - s.a2 * y;
    return y;
  }
  function median(a) {
    var b = a.slice().sort(function (x, y) { return x - y; }), n = b.length;
    return n % 2 ? b[(n - 1) / 2] : 0.5 * (b[n / 2 - 1] + b[n / 2]);
  }

  function PulseEngine(opts) {
    var k; this.o = {};
    for (k in DEFAULTS) this.o[k] = opts && typeof opts[k] === 'number' ? opts[k] : DEFAULTS[k];
    this.tmp = new Float64Array(SPEC_N);
    this.P = new Float64Array(BPM_MAX - A_MIN + 1);
    this.reset();
  }

  PulseEngine.prototype.reset = function () {
    this.prev = null;
    this.nextT = 0;
    this.buf = [new Float64Array(WIN), new Float64Array(WIN), new Float64Array(WIN)];
    this.bufI = 0; this.bufN = 0;
    this.filt = [makeBiquad('hp', F_LO, 0.5176), makeBiquad('hp', F_LO, 0.7071), makeBiquad('hp', F_LO, 1.9319),
                 makeBiquad('lp', F_HI, 0.5412), makeBiquad('lp', F_HI, 1.3066)];
    // a second, wider view of the same signal, for the spectrum only
    // fingertip: the signal is strong, so a gentle filter is enough and keeps beat timing true
    if (this.o.scalar) this.filt = [makeBiquad('hp', 0.4, 0.7071), makeBiquad('lp', 3.5, 0.5412), makeBiquad('lp', 3.5, 1.3066)];
    this.base = 0;
    this.filtA = [makeBiquad('hp', 0.45, 0.5412), makeBiquad('hp', 0.45, 1.3066),
                  makeBiquad('lp', F_HI, 0.5412), makeBiquad('lp', F_HI, 1.3066)];
    this.sig = new Float64Array(SPEC_N); this.sigI = 0; this.sigN = 0;
    this.rawPow = 0; this.pow = 0;
    this.y1 = 0; this.y2 = 0; this.lastPeakT = -1e9; this.beatTimes = [];
    this.bp = null; this.bpF = 0; this.z1 = 0; this.z2 = 0; this.lastFollowT = -1e9; this.followTimes = [];
    this.sinceSpec = 0;
    this.hrSpec = 0; this.quality = 0; this.reg = 0; this.stable = 0; this.qMean = 0;
    this.hist = [];
    this.wave = new Float32Array(180); this.waveI = 0;   // last 6 s of the filtered wave, for drawing
    this.ibis = [];                                      // beat-to-beat intervals, 0 marks a break
    this.rr = [];                                        // the same with the time of each beat, for breathing
    // face: the pulse followed as a whole wave (see sample), and the heart rate it gives, five readings a second
    this.dTh = 0; this.dPhi = 0; this.dPrev = 0; this.dAmp = 0; this.dN = 0; this.dRef = 0; this.dTot = new Float64Array(16); this.dOld = new Float64Array(64);
    var df = this.o.demodF; this.curve = [];
    this.dI = [makeBiquad('lp', df, 0.5412), makeBiquad('lp', df, 1.3066)]; this.dQ = [makeBiquad('lp', df, 0.5412), makeBiquad('lp', df, 1.3066)];
    this.good = 0; this.slow = 0; this.bad = 0; this.low = 0; this.locked = false; this.track = 0;
    this.hr = 0;
  };

  PulseEngine.prototype.state = function (beats) {
    return {
      beats: beats,
      locked: this.locked,
      hr: this.hr,
      quality: this.quality,
      progress: Math.min(1, this.sigN / SPEC_MIN)
    };
  };

  /* t in seconds; r, g, b: mean colour of the face region in this frame. */
  PulseEngine.prototype.push = function (t, r, g, b) {
    var p = this.prev, beats = 0;
    if (p && t - p.t > GAP_MAX) { this.reset(); p = null; }      // long stall: start over. Short ones are bridged below
    if (!p) { this.prev = { t: t, r: r, g: g, b: b }; this.nextT = t; return this.state(0); }
    if (t <= p.t) return this.state(0);
    while (this.nextT <= t) {                                    // resample to an even 30 Hz
      var k = (this.nextT - p.t) / (t - p.t);
      beats += this.sample(this.nextT, p.r + k * (r - p.r), p.g + k * (g - p.g), p.b + k * (b - p.b));
      this.nextT += 1 / FS;
    }
    this.prev = { t: t, r: r, g: g, b: b };
    return this.state(beats);
  };

  /* Time of a local maximum between three samples, or -1. */
  function peakTime(tu, y2, y1, y) {
    if (!(y1 > y2 && y1 >= y)) return -1;
    var den = y2 - 2 * y1 + y;
    return tu - 1 / FS + (den < 0 ? 0.5 * (y2 - y) / den : 0) / FS;
  }

  PulseEngine.prototype.sample = function (tu, r, g, b) {
    var i = this.bufI, R = this.buf[0], G = this.buf[1], B = this.buf[2], j;
    R[i] = r; G[i] = g; B[i] = b;
    this.bufI = (i + 1) % WIN;
    if (this.bufN < WIN) { this.bufN++; if (this.bufN < WIN) return 0; }

    var x;
    if (this.o.scalar) {
      // Fingertip: the whole picture brightens and dims with the blood. Compare the newest value with the recent mean.
      // The baseline is a slow average, so the timing of each beat is not bent by the filtering.
      this.base = this.base ? this.base + (r - this.base) / (2 * FS) : r;
      if (this.base < 1) return 0;
      x = -(r / this.base - 1);                                  // sign: up = more blood (darker picture)
    } else {
      // Plane-orthogonal-to-skin projection (Wang et al. 2017): cancels brightness changes
      // that hit all three channels alike and keeps the blood-volume colour change.
      var mr = 0, mg = 0, mb = 0;
      for (j = 0; j < WIN; j++) { mr += R[j]; mg += G[j]; mb += B[j]; }
      mr /= WIN; mg /= WIN; mb /= WIN;
      if (mr < 1 || mg < 1 || mb < 1) return 0;
      var v1 = 0, v2 = 0, l1 = 0, l2 = 0;
      for (j = 0; j < WIN; j++) {
        var rn = R[j] / mr - 1, gn = G[j] / mg - 1, bn = B[j] / mb - 1;
        var s1 = gn - bn, s2 = gn + bn - 2 * rn;
        v1 += s1 * s1; v2 += s2 * s2;
        if (j === i) { l1 = s1; l2 = s2; }
      }
      var alpha = v2 > 1e-14 ? Math.sqrt(v1 / v2) : 0;
      x = -(l1 + alpha * l2);                                    // sign: up = more blood
    }

    // Limit spikes from sudden movement so they do not ring through the filter.
    var a = Math.max(1 / (3 * FS), 1 / (this.sigN + 1));
    if (this.sigN > FS) {
      var lim = 4 * Math.sqrt(this.rawPow);
      if (x > lim) x = lim; else if (x < -lim) x = -lim;
    }
    this.rawPow += a * (x * x - this.rawPow);

    var y = x, ya = x;
    for (j = 0; j < this.filt.length; j++) y = step(this.filt[j], y);
    for (j = 0; j < this.filtA.length; j++) ya = step(this.filtA[j], ya);
    this.sig[this.sigI] = ya; this.sigI = (this.sigI + 1) % SPEC_N; this.sigN++;
    this.pow += a * (y * y - this.pow);
    this.wave[this.waveI] = y; this.waveI = (this.waveI + 1) % 180;

    // Face: a single beat is too faint to time well, so the pulse is followed as a whole wave instead. It is compared
    // with a steady wave at the rate already found; how fast the two drift apart tells the heart rate at each moment.
    if (!this.o.wideBeats && this.hrSpec) {
      // the steady wave keeps a slow average of the found rate, so its own changes do not leak into the reading
      this.dRef = this.dRef && Math.abs(this.dRef - this.hrSpec) < 9 ? this.dRef + (this.hrSpec - this.dRef) / (8 * FS) : this.hrSpec;
      this.dTh += 2 * Math.PI * this.dRef / 60 / FS;
      var di = step(this.dI[1], step(this.dI[0], y * Math.cos(this.dTh))), dq = step(this.dQ[1], step(this.dQ[0], -y * Math.sin(this.dTh)));
      var ph = Math.atan2(dq, di), dd = ph - this.dPrev, amp = Math.sqrt(di * di + dq * dq);
      this.dPrev = ph; this.dPhi += dd > Math.PI ? dd - 2 * Math.PI : dd < -Math.PI ? dd + 2 * Math.PI : dd;
      this.dAmp += (amp - this.dAmp) / (4 * FS);
      // the smoothing shows the drift late, so the steady wave is taken from that same earlier moment
      var late = Math.min(63, Math.round(0.416 / this.o.demodF * FS)), old = this.dOld[(this.dN + 64 - late) % 64];
      this.dOld[this.dN % 64] = this.dTh;
      var tot = (this.dN >= late ? old : this.dTh) + this.dPhi, was = this.dTot[this.dN % 16];
      this.dTot[this.dN % 16] = tot; this.dN++;
      if (this.dN % 6 === 0) {
        // a reading counts only while the pulse is being followed and its wave has not faded: in a fade the timing is lost
        var rate = this.dN > 3 * FS && this.locked && amp > 0.3 * this.dAmp ? 60 * (tot - was) / (2 * Math.PI * 16 / FS) : 0;
        this.curve.push({ t: tu - 0.8, hr: rate > 35 && rate < 200 ? rate : 0 });
        if (this.curve.length > 240) this.curve.shift();
      }
    }

    // Wide listening: every local maximum that is tall enough. Used to judge whether there is a pulse at all,
    // and, when the signal is strong, as the beats themselves.
    var tp = this.sigN > FS ? peakTime(tu, this.y2, this.y1, y) : -1, wide = 0;
    if (tp >= 0 && this.y1 > 0.6 * Math.sqrt(this.pow) &&
        tp - this.lastPeakT >= (this.hrSpec ? 0.6 * 60 / this.hrSpec : 0.33)) {
      var gap = tp - this.lastPeakT;
      this.ibis.push(gap > 0.33 && gap < 1.6 ? gap : 0);
      if (this.ibis.length > 40) this.ibis.shift();
      // For breathing, a gap of two or three beats (a short camera stall) is filled in evenly instead of breaking the run.
      var T1 = this.hrSpec ? 60 / this.hrSpec : 0, parts = T1 ? Math.round(gap / T1) : 1, f;
      if (gap > 0.33 && gap < 1.6) this.rr.push({ t: tp, iv: gap });
      else if (T1 && (parts === 2 || parts === 3) && Math.abs(gap / parts - T1) < 0.25 * T1) {
        for (f = 1; f <= parts; f++) this.rr.push({ t: tp - gap + f * gap / parts, iv: gap / parts });
      } else this.rr.push({ t: tp, iv: 0 });
      while (this.rr.length > 90) this.rr.shift();
      this.lastPeakT = tp;
      this.beatTimes.push(tp);
      if (this.beatTimes.length > 12) this.beatTimes.shift();
      wide = 1;
      if (this.o.wideBeats) this.updateHr();
    }
    this.y2 = this.y1; this.y1 = y;

    // Beat follower: listens narrowly around the rate already found, so a faint pulse still gives clean beats.
    var beat = 0;
    if (this.hrSpec) {
      var f0 = this.hrSpec / 60;
      if (!this.bp || Math.abs(f0 - this.bpF) > 0.02 * this.bpF) {
        var nb = makeBiquad('bp', f0, this.o.followQ);
        if (this.bp) { nb.z1 = this.bp.z1; nb.z2 = this.bp.z2; }
        this.bp = nb; this.bpF = f0;
      }
      var z = step(this.bp, y);
      var tf = peakTime(tu, this.z2, this.z1, z);
      if (tf >= 0 && this.z1 > 0 && tf - this.lastFollowT >= 0.55 / f0) {
        this.lastFollowT = tf;
        this.followTimes.push(tf);
        if (this.followTimes.length > 12) this.followTimes.shift();
        beat = 1;
        this.updateHr();
      }
      this.z2 = this.z1; this.z1 = z;
    }

    if (++this.sinceSpec >= FS / 2 && this.sigN >= SPEC_MIN) {
      this.sinceSpec = 0;
      this.spectrum();
      this.updateHr();
    }
    return (this.o.wideBeats ? wide : beat) && this.locked ? 1 : 0;
  };

  /* Where is the power in the last 10 s? A real pulse puts most of it in one narrow peak. */
  PulseEngine.prototype.spectrum = function () {
    var n = Math.min(this.sigN, SPEC_N), start = (this.sigI - n + SPEC_N) % SPEC_N;
    var w = this.tmp, P = this.P, k, bpm, o = this.o;
    for (k = 0; k < n; k++) {
      w[k] = this.sig[(start + k) % SPEC_N] * (0.5 - 0.5 * Math.cos(2 * Math.PI * k / (n - 1)));
    }
    for (bpm = A_MIN; bpm <= BPM_MAX; bpm++) {
      var w0 = 2 * Math.PI * (bpm / 60) / FS, re = 0, im = 0;
      for (k = 0; k < n; k++) { re += w[k] * Math.cos(w0 * k); im += w[k] * Math.sin(w0 * k); }
      P[bpm - A_MIN] = re * re + im * im;
    }
    var self = this;
    function mean(a, b) {                                  // mean power between two rates, inside what was computed
      a = Math.max(A_MIN, a); b = Math.min(BPM_MAX, b);
      if (b - a < 3) return -1;
      var t = 0; for (var i = a; i <= b; i++) t += P[i - A_MIN];
      return t / (b - a + 1);
    }
    // How far a candidate stands above its surroundings, on both sides. A slow drift is a slope:
    // it is always lower than what lies to its left, so it never qualifies.
    function standsOut(c) {
      var top = mean(c - o.topHalf, c + o.topHalf), left = mean(c - o.sideFar, c - o.sideNear), right = mean(c + o.sideNear, c + o.sideFar);
      var around = Math.max(left, right);
      return around > 0 ? top / around : 0;
    }
    // The pulse is the tallest true peak. Once locked, only the neighbourhood of the rate being followed is searched.
    var from = BPM_MIN, to = BPM_MAX - 1;
    if (this.locked) { from = Math.max(from, Math.round(this.track - o.reach)); to = Math.min(to, Math.round(this.track + o.reach)); }
    var best = 0, bestP = 0, pk;
    for (bpm = from; bpm <= to; bpm++) {
      pk = P[bpm - A_MIN];
      if (pk > bestP && pk >= P[bpm - 1 - A_MIN] && pk > P[bpm + 1 - A_MIN] && standsOut(bpm) >= o.prom) { bestP = pk; best = bpm; }
    }
    // A peak at twice the true rate can win when the wave is sharp: prefer the lower one if it is there.
    var half = Math.round(best / 2), h;
    if (!this.locked && best && half >= BPM_MIN) {
      for (h = half - 4; h <= half + 4; h++) {
        if (h < BPM_MIN) continue;
        pk = P[h - A_MIN];
        if (pk >= 0.35 * bestP && pk >= P[h - 1 - A_MIN] && pk > P[h + 1 - A_MIN] && standsOut(h) >= o.prom) { best = h; bestP = pk; break; }
      }
    }
    var q = 0, hr = best || this.track || 0;
    if (best) {
      // Share of power in the peak (and its overtone) against a noise floor taken from the median of the pulse band,
      // so that an interference parked elsewhere in the band does not hide a clear pulse.
      var near = 0, inPeak = 0, band = Array.prototype.slice.call(P, BPM_MIN - A_MIN);
      for (bpm = Math.max(BPM_MIN, best - 6); bpm <= Math.min(BPM_MAX, best + 6); bpm++) { near += P[bpm - A_MIN]; inPeak++; }
      for (bpm = 2 * best - 10; bpm <= 2 * best + 10; bpm++) if (bpm <= BPM_MAX) { near += P[bpm - A_MIN]; inPeak++; }
      var floor = median(band) / o.floorK * (band.length - inPeak);
      q = near / (near + floor);
      var pa = P[best - 1 - A_MIN], pc = P[best + 1 - A_MIN], d = pa - 2 * bestP + pc;
      if (d < 0) hr = best + 0.5 * (pa - pc) / d;
    }
    this.quality = q;
    this.hrSpec = hr;

    // Does the rate hold still? Noise wanders from one estimate to the next; a pulse stays put.
    this.hist.push({ hr: hr, q: q });
    if (this.hist.length > HIST + BACK) this.hist.shift();
    var n = this.hist.length, stable = 0, qMean = 0, full = n >= HIST, hs = [];
    if (full) {
      for (k = n - HIST; k < n; k++) { hs.push(this.hist[k].hr); qMean += this.hist[k].q / HIST; }
      var med = median(hs);
      for (k = 0; k < HIST; k++) if (Math.abs(hs[k] - med) <= 4) stable++;
    }
    this.stable = stable; this.qMean = qMean;
    var reg = this.reg = this.regularity();
    var before = n > BACK ? this.hist[n - 1 - BACK] : null;

    var quick = q >= o.qLock && reg >= o.regLock;
    var patient = full && before !== null && stable >= o.slowStable && qMean >= o.qSlow &&
                  before.q >= o.slowBackQ && Math.abs(before.hr - hr) <= o.slowAgree;
    this.good = quick ? this.good + 1 : 0;
    this.slow = patient ? this.slow + 1 : 0;
    if (!this.locked && (this.good >= 2 || this.slow >= o.slowHold)) { this.locked = true; this.bad = 0; this.track = hr; }
    else if (this.locked) {
      // A short loss is ridden out at the last rate; only a loss that lasts lets go.
      var missing = q < o.qDrop;
      this.bad = missing ? this.bad + 1 : Math.max(0, this.bad - 2);
      if (!missing) this.track += 0.3 * (hr - this.track);
      this.low = full && qMean < o.qKeep ? this.low + 1 : 0;                 // weak for a long stretch, not just a moment
      if (this.bad >= o.coast || this.low >= 6) { this.locked = false; this.hist = []; this.good = 0; this.slow = 0; this.low = 0; }
    }
  };

  /* Share of the last beats whose spacing stays close to the spacing before it.
     A pulse changes pace gradually, even in deep slow breathing; noise jumps around. */
  PulseEngine.prototype.regularity = function () {
    var bt = this.beatTimes, n = bt.length, ok = 0, pairs = 0, i;
    if (n < 8 || !this.hrSpec) return 0;
    var T0 = 60 / this.hrSpec;
    for (i = n - 6; i < n; i++) {
      var a = bt[i - 1] - bt[i - 2], b = bt[i] - bt[i - 1];
      pairs++;
      if (Math.abs(b - a) < 0.2 * 0.5 * (a + b) && b > 0.6 * T0 && b < 1.6 * T0) ok++;
    }
    return ok / pairs;
  };

  /* Beat-to-beat rate when the recent beats agree with the spectrum, else the spectrum's rate. */
  PulseEngine.prototype.updateHr = function () {
    if (!this.hrSpec) return;
    var T0 = 60 / this.hrSpec, bt = this.o.wideBeats ? this.beatTimes : this.followTimes, iv = [], i;
    for (i = Math.max(1, bt.length - 8); i < bt.length; i++) {
      var d = bt[i] - bt[i - 1];
      if (d > 0.7 * T0 && d < 1.4 * T0) iv.push(d);
    }
    if (iv.length >= 4) {
      var hb = 60 / median(iv);
      this.hr = Math.abs(hb - this.hrSpec) <= 6 ? hb : this.hrSpec;
    } else {
      this.hr = this.hrSpec;
    }
  };

  /* Beat-to-beat variability (RMSSD, in milliseconds) over the recent beats; 0 until there are enough clean ones. */
  PulseEngine.prototype.hrv = function () {
    var b = this.ibis, n = 0, sum = 0, i;
    for (i = 1; i < b.length; i++) {
      if (!b[i] || !b[i - 1]) continue;
      var d = b[i] - b[i - 1];
      if (Math.abs(d) > 0.3 * b[i - 1]) continue;                // a missed or extra beat, not variability
      sum += d * d; n++;
    }
    return n >= 12 ? 1000 * Math.sqrt(sum / n) : 0;
  };

  /* Breathing rate (breaths per minute) read from the way the heart speeds up on the in-breath and slows on the
     out-breath. Needs 20 s of unbroken beats; returns 0 when no clear breathing rhythm shows in them. */
  PulseEngine.prototype.breath = function () {
    var rr = this.rr, n = rr.length, i, k;
    if (n < 16 || !rr[n - 1].iv) return 0;
    var end = rr[n - 1].t, s0 = n - 1;
    while (s0 > 0 && rr[s0 - 1].iv && end - rr[s0 - 1].t <= 45) s0--;
    var span = end - rr[s0].t;
    if (n - s0 < 14 || span < 20) return 0;
    var M = Math.floor(span * 4), x = [], j = s0, mean = 0, tm = 0;
    for (i = 0; i < M; i++) {                                     // intervals on an even 4-per-second grid
      var t = rr[s0].t + i / 4;
      while (j < n - 2 && rr[j + 1].t < t) j++;
      var a = rr[j], b = rr[j + 1], u = (t - a.t) / (b.t - a.t);
      x.push(a.iv + u * (b.iv - a.iv)); mean += x[i]; tm += i;
    }
    mean /= M; tm /= M;
    var sxy = 0, sxx = 0, pow = 0;
    for (i = 0; i < M; i++) { sxy += (i - tm) * (x[i] - mean); sxx += (i - tm) * (i - tm); }
    for (i = 0; i < M; i++) {                                     // take out the level and any steady drift
      x[i] = (x[i] - mean - (sxy / sxx) * (i - tm)); pow += x[i] * x[i];
      x[i] *= 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (M - 1));
    }
    if (Math.sqrt(pow / M) < 0.010) return 0;                     // the heart rate hardly moves: nothing to read
    var P = [], total = 0, best = 0, bestP = 0;
    for (k = 0; k <= 52; k++) {                                   // 4 to 30 breaths a minute, in half steps
      var w0 = 2 * Math.PI * ((4 + k / 2) / 60) / 4, re = 0, im = 0;
      for (i = 0; i < M; i++) { re += x[i] * Math.cos(w0 * i); im += x[i] * Math.sin(w0 * i); }
      P.push(re * re + im * im); total += P[k];
      if (P[k] > bestP) { bestP = P[k]; best = k; }
    }
    var near = 0;
    for (k = Math.max(0, best - 3); k <= Math.min(52, best + 3); k++) near += P[k];
    return best > 0 && best < 52 && near / total >= 0.6 ? 4 + best / 2 : 0;
  };

  root.PulseEngine = PulseEngine;
  if (typeof module !== 'undefined' && module.exports) module.exports = PulseEngine;
})(typeof self !== 'undefined' ? self : this);
