/* Resonance between breathing and heart rate, and the guide that helps to raise it.
   Score 0-100 from two things read in the last 30 s of beats: how far the heart rate swings with each breath
   (peak to trough, beats per minute) and how much of that swing sits in one steady rhythm. */
(function () {
  'use strict';
  // The heart rate of the last 30 s, four values a second: from the beats themselves (fingertip), or from the pulse
  // followed as a whole wave (face). Null while there is too little of it without a break.
  function rates(e) {
    var face = !e.o.wideBeats, p = face ? e.curve : e.rr, n = p.length, x = [], i, j;
    function ok(k) { return face ? p[k].hr : p[k].iv; }
    if (n < 14 || !ok(n - 1)) return null;
    var end = p[n - 1].t, s0 = n - 1;
    while (s0 > 0 && ok(s0 - 1) && end - p[s0 - 1].t <= 30) s0--;
    var span = end - p[s0].t;
    if (n - s0 < 12 || span < 18) return null;
    for (i = 0, j = s0; i < Math.floor(span * 4); i++) {
      var t = p[s0].t + i / 4;
      while (j < n - 2 && p[j + 1].t < t) j++;
      var a = p[j], b = p[j + 1], u = (t - a.t) / (b.t - a.t);
      x.push(face ? a.hr + u * (b.hr - a.hr) : 60 / (a.iv + u * (b.iv - a.iv)));
    }
    return x;
  }
  function fit(rows) {                                            // least squares: the weights that make the curves add up to the last column
    var n = rows[0].length - 1, A = [], i, j, k, q;
    for (i = 0; i < n; i++) { A.push([]); for (j = 0; j <= n; j++) A[i].push(0); }
    for (q = 0; q < rows.length; q++) for (i = 0; i < n; i++) for (j = 0; j <= n; j++) A[i][j] += rows[q][i] * rows[q][j];
    for (i = 0; i < n; i++) {
      var p = i;
      for (k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
      var sw = A[i]; A[i] = A[p]; A[p] = sw;
      if (!A[i][i]) A[i][i] = 1e-12;
      for (k = 0; k < n; k++) if (k !== i) { var f = A[k][i] / A[i][i]; for (j = i; j <= n; j++) A[k][j] -= f * A[i][j]; }
    }
    return A.map(function (row, m) { return row[n] / row[m]; });
  }
  /* Face: the ring sets the pace, so the swing is read at that pace only (breaths a minute). Looking for the strongest
     pace instead lets the unrest of a faint reading pass for a small resonance. Null while there is too little to read. */
  function middle(list) { return list.slice().sort(function (p, q) { return p - q; })[list.length >> 1]; }
  function atPace(e, pace) {
    var c = e.curve, n = c.length, i, k, pass;
    if (n < 14) return null;
    var end = c[n - 1].t, recent = c.filter(function (p) { return end - p.t <= 30; }), g = recent.filter(function (p) { return p.hr; });
    if (g.length < 12 || end - g[g.length - 1].t > 4) return null;             // the pulse was lost more than a moment ago
    var t0 = g[0].t, span = g[g.length - 1].t - t0;
    if (span < 18 || g.length < 0.6 * recent.filter(function (p) { return p.t >= t0; }).length) return null;
    // Readings from a face jump now and then to a rate no heart could reach in that moment. They must not decide the score:
    // the far ones are left out, and the rest count less the further they lie from the curve that fits the others.
    var mid = middle(g.map(function (p) { return p.hr; }));
    g = g.filter(function (p) { return Math.abs(p.hr - mid) < 15; });
    if (g.length < 12) return null;
    var w = 2 * Math.PI * pace / 60, weight = g.map(function () { return 1; }), a, b, r0 = 0, r1 = 0, lo = 1e9, hi = -1e9;
    var shapes = g.map(function (p) {
      var t = p.t;
      return [1, (t - t0) / span - 0.5, Math.cos(w * t), Math.sin(w * t), Math.cos(2 * w * t), Math.sin(2 * w * t)];
    });
    function weighted(terms) {
      return fit(g.map(function (p, j) { var q = Math.sqrt(weight[j]); return shapes[j].slice(0, terms).concat(p.hr).map(function (v) { return v * q; }); }));
    }
    function miss(j, by) { var y = g[j].hr; for (k = 0; k < by.length; k++) y -= by[k] * shapes[j][k]; return Math.abs(y); }
    for (pass = 0; pass < 4; pass++) {
      b = weighted(6);
      if (pass === 3) break;
      var off = g.map(function (p, j) { return miss(j, b); }), far = 4.7 * (1.48 * middle(off) + 0.5);
      weight = off.map(function (d) { return d < far ? Math.pow(1 - d * d / (far * far), 2) : 0; });
    }
    a = weighted(2);
    for (i = 0; i < g.length; i++) { r0 += weight[i] * Math.pow(miss(i, a), 2); r1 += weight[i] * Math.pow(miss(i, b), 2); }
    for (i = 0; i < 100; i++) {
      var x = 2 * Math.PI * i / 100, y = b[2] * Math.cos(x) + b[3] * Math.sin(x) + b[4] * Math.cos(2 * x) + b[5] * Math.sin(2 * x);
      lo = Math.min(lo, y); hi = Math.max(hi, y);
    }
    // the curve is smooth, so it holds far fewer separate readings than points: about one for every two seconds
    var ne = Math.max(10, span / 2), share = r0 ? 1 - (r1 / (ne - 6)) / (r0 / (ne - 2)) : 0;
    return { amp: hi - lo, steady: Math.max(0, Math.min(1, (share - 0.15) / 0.5)) };
  }
  /* pace: the breaths a minute that the ring is showing. With it, a reading from the face is taken at that pace only. */
  PulseEngine.prototype.resonance = function (pace) {
    var i, k, none = { score: 0, amp: 0, focus: 0, rate: 0 };
    if (pace && !this.o.wideBeats) {
      var f = atPace(this, pace);
      return f ? { score: Math.max(1, Math.round(100 * (1 - Math.exp(-f.amp / 8)) * f.steady)), amp: f.amp, focus: 0.4 + 0.5 * f.steady, rate: pace } : none;
    }
    var x = rates(this);
    if (!x) return none;
    var M = x.length, mean = 0, tm = (M - 1) / 2, sxy = 0, sxx = 0, W = 0;
    for (i = 0; i < M; i++) mean += x[i] / M;
    for (i = 0; i < M; i++) { sxy += (i - tm) * (x[i] - mean); sxx += (i - tm) * (i - tm); }
    for (i = 0; i < M; i++) {
      var w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (M - 1));
      x[i] = (x[i] - mean - sxy / sxx * (i - tm)) * w; W += w;
    }
    var P = [], total = 0, best = 0;
    for (k = 0; k <= 56; k++) {                                   // 3 to 31 a minute, in half steps
      var w0 = 2 * Math.PI * (3 + k / 2) / 240, re = 0, im = 0;
      for (i = 0; i < M; i++) { re += x[i] * Math.cos(w0 * i); im += x[i] * Math.sin(w0 * i); }
      P.push(re * re + im * im); total += P[k];
      if (P[k] > P[best]) best = k;
    }
    var near = 0;
    for (k = Math.max(0, best - 5); k <= Math.min(56, best + 5); k++) near += P[k];
    var amp = 4 * Math.sqrt(P[best]) / W, focus = total ? near / total : 0;
    var steady = Math.max(0, Math.min(1, (focus - 0.4) / 0.5));
    return { score: Math.max(1, Math.round(100 * (1 - Math.exp(-amp / 8)) * steady)), amp: amp, focus: focus, rate: 3 + best / 2 };
  };

  /* Finds a person's own pace: guides them through five paces and keeps the one where the heart rate swings most, steadily.
     Time counts only while there is a valid reading, so a slip of the finger pauses it. */
  var TEST = [6.5, 6, 5.5, 5, 4.5], SETTLE = 38, LISTEN = 32;     // seconds for each pace
  function PaceFinder() { this.i = 0; this.t = 0; this.sum = 0; this.n = 0; this.found = []; this.best = 0; }
  PaceFinder.prototype.pace = function () { return TEST[this.i]; };
  PaceFinder.prototype.left = function () { return Math.max(0, (TEST.length - this.i) * (SETTLE + LISTEN) - this.t); };
  PaceFinder.prototype.step = function (dt, r) {                  // true when the pace has changed or the test is over
    if (!r || !r.score) return false;
    this.t += dt;
    if (this.t > SETTLE) { this.sum += r.amp * Math.max(0, Math.min(1, (r.focus - 0.4) / 0.5)); this.n++; }
    if (this.t < SETTLE + LISTEN) return false;
    this.found.push(this.sum / this.n);
    this.t = this.sum = this.n = 0;
    if (++this.i === TEST.length) this.best = TEST[this.found.indexOf(Math.max.apply(null, this.found))];
    return true;
  };
  PulseEngine.PaceFinder = PaceFinder;
  if (typeof document === 'undefined') return;

  var $ = function (id) { return document.getElementById(id); };
  var ring = $('ring'), word = $('word'), tip = $('tip'), num = $('res'), heart = $('heart');
  var wordTxt = $('wordTxt'), count = $('count'), arc = $('arc'), shownCount = '', shownIn = null, shownArc = -1;
  var PACES = [6, 5.5, 5, 4.5, 7, 6.5], pace = PACES[0], t0 = 0, lastCalc = 0, r = null, shown = 0, was = false, ringW = 0;
  function fitRing() { var hw = heart.offsetWidth; if (hw !== ringW) { ringW = hw; ring.style.width = hw + 'px'; } }   // only when the heart has changed size
  // First time: the person's own pace is found quietly in the background, then remembered on the phone.
  var finder = null, known = false, done = 0;
  try { var kept = +localStorage.getItem('heart-pace'); if (PACES.indexOf(kept) >= 0) { pace = kept; known = true; } } catch (e) {}
  // A short session can end before all paces are tried, so the results so far are kept and the next session goes on from there.
  function newFinder() {
    var f = new PaceFinder();
    try {
      var got = JSON.parse(localStorage.getItem('heart-pace-test'));
      if (Array.isArray(got) && got.length < TEST.length && got.every(isFinite)) { f.found = got; f.i = got.length; }
    } catch (e) {}
    return f;
  }
  function setPace(p) { pace = p; t0 = performance.now(); }

  function advice(e) {
    if (!r || !r.score) return 'Breathe with the ring';
    if (done && performance.now() - done < 15000) return 'Found your own pace: ' + pace + ' breaths a minute';
    if (!e.o.wideBeats) {                                         // face: a small swing at the ring's pace says more than its steadiness
      if (r.amp < 2.5) return 'Breathe with the ring';
      if (r.amp < 5) return 'Breathe a little deeper, softly, from the belly';
    }
    var br = e.o.wideBeats ? e.breath() || (r.focus > 0.7 ? r.rate : 0) : 0;
    if (br > pace + 1.5) return 'Slow down. Breathe with the ring';
    if (r.focus < 0.7) return 'Keep every breath the same length';
    if (r.amp < 5) return 'Breathe a little deeper, softly, from the belly';
    if (shown < 60) return 'Good. Let the out-breath be long and easy';
    return 'In resonance. Stay with it';
  }

  function ringAt(ms) {                                           // 0 = empty, 1 = full; in 40% of the breath, out 60%
    var T = 60000 / pace, p = (((ms - t0) % T) + T) % T / T;
    return p < 0.4 ? 0.5 - 0.5 * Math.cos(Math.PI * p / 0.4) : 0.5 + 0.5 * Math.cos(Math.PI * (p - 0.4) / 0.6);
  }

  window.HeartGuide = {
    /* The heart rate itself over the last 30 s, against the breath of the ring. False while there is too little to draw. */
    draw: function (cv, now, e, locked, hue) {
      var rr = e.rr, pts = [], i, SPAN = 30, W = cv.width, H = cv.height;
      if (!locked || !e.prev) return false;
      for (i = 0; i < rr.length; i++) if (rr[i].iv && e.prev.t - rr[i].t < SPAN + 2) pts.push([rr[i].t - rr[i].iv / 2, 60 / rr[i].iv]);
      if (pts.length < 8) return false;
      for (i = pts.length - 2; i > 0; i--) pts[i][1] = 0.25 * pts[i - 1][1] + 0.5 * pts[i][1] + 0.25 * pts[i + 1][1];
      var lo = 1e9, hi = 0;
      pts.forEach(function (p) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); });
      var mid = (lo + hi) / 2, half = Math.max(5, (hi - lo) / 2), u = H / 100, g = cv.getContext('2d');
      function X(t) { return W * (1 - (e.prev.t - t) / SPAN); }
      function Y(v) { return H * (0.46 - 0.25 * v); }
      g.clearRect(0, 0, W, H);
      g.lineJoin = 'round';
      g.beginPath();                                               // the ring's breath, filled softly
      for (i = 0; i <= 120; i++) g.lineTo(W * i / 120, Y(2 * ringAt(Math.max(t0, now - SPAN * 1000 * (1 - i / 120))) - 1));
      g.lineTo(W, H); g.lineTo(0, H); g.closePath();
      g.fillStyle = 'rgba(255,255,255,.13)'; g.fill();
      g.beginPath();                                               // the heart rate
      g.moveTo(X(pts[0][0]), Y((pts[0][1] - mid) / half));
      for (i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i], ax = X(a[0]), ay = Y((a[1] - mid) / half), bx = X(b[0]), by = Y((b[1] - mid) / half), m = (ax + bx) / 2;
        g.bezierCurveTo(m, ay, m, by, bx, by);
      }
      g.lineWidth = 2.2 * u; g.strokeStyle = 'hsl(' + hue.toFixed(0) + ' 85% 68%)'; g.stroke();
      g.font = '600 ' + (6.6 * u).toFixed(0) + 'px sans-serif'; g.textBaseline = 'top';
      g.fillStyle = '#fff'; g.fillText('Your heart', 4 * u, 4 * u);
      g.fillStyle = 'rgba(255,255,255,.6)'; g.textAlign = 'right'; g.fillText('Breath', W - 4 * u, 4 * u); g.textAlign = 'left';
      return true;
    },
    /* Called on every drawn frame. Returns the place on the colour scale, or null while unknown. */
    frame: function (now, e, locked, running) {
      if (running && !was) { finder = known ? null : newFinder(); if (finder) pace = finder.pace(); t0 = now; fitRing(); }
      was = running;
      ring.style.display = running ? 'block' : 'none';
      word.style.display = running ? 'flex' : 'none';
      if (running) {
        // where we are in this breath: in for 40% of it, out for 60%; the seconds left count down to the switch
        var T = 60000 / pace, at = (((now - t0) % T) + T) % T, inT = 0.4 * T, inn = at < inT;
        var left = inn ? inT - at : T - at, part = inn ? at / inT : (at - inT) / (T - inT);
        var f = ringAt(now);
        ring.style.transform = 'scale(' + (0.96 + 0.16 * f).toFixed(4) + ')';     // never smaller than the heart itself
        ring.style.opacity = (0.35 + 0.5 * f).toFixed(3);
        if (inn !== shownIn) {
          shownIn = inn;
          wordTxt.textContent = inn ? 'Breathe in' : 'Breathe out';
          word.classList.toggle('is-in', inn); word.classList.toggle('is-out', !inn);
          ring.classList.toggle('is-out', !inn);
        }
        var c = String(Math.max(1, Math.ceil(left / 1000)));
        if (c !== shownCount) {
          shownCount = c; count.textContent = c;
          count.classList.toggle('is-soon', +c <= 3);
          count.classList.remove('pop'); void count.offsetWidth; count.classList.add('pop');
        }
        var off = Math.round(part * 1000) / 10;                      // the arc runs down as the seconds do
        if (off !== shownArc) { shownArc = off; arc.style.strokeDashoffset = off; }
      } else shownIn = null;
      if (now - lastCalc > 500) {
        var dt = Math.min(1, (now - lastCalc) / 1000);
        lastCalc = now;
        r = locked ? e.resonance(e.o.wideBeats ? 0 : pace) : null;
        if (running) fitRing();
        if (finder && running && finder.step(dt, r)) {
          if (finder.best) {
            setPace(finder.best); finder = null; known = true; done = performance.now();
            try { localStorage.setItem('heart-pace', pace); } catch (x) {}
          } else {
            setPace(finder.pace());
            try { localStorage.setItem('heart-pace-test', JSON.stringify(finder.found)); } catch (x) {}
          }
        }
        if (!r || !r.score) shown = 0; else shown = shown ? shown + 0.4 * (r.score - shown) : r.score;
        num.textContent = shown ? Math.round(shown) : '–';
        tip.textContent = !running ? this.summary || (e.o.wideBeats ? 'Cover the back camera and flash with a fingertip, then tap Start' : 'Stand the phone up, keep your face in the frame, then tap Start') : locked ? advice(e) : 'Hold still and breathe with the ring';
      }
      return locked && shown ? 1 - shown / 100 : null;
    },
    summary: '',                                                   // said in place of the first instruction after a session
    now: function (ms) { return { score: shown, swing: r ? r.amp : 0, pace: pace, breath: ringAt(ms) }; },
    info: function () { return r; }
  };
})();
