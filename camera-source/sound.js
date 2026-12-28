/* Heartbeat sound: one "lub-dub" for every beat that is actually detected, so its rhythm is the person's own. */
(function () {
  'use strict';
  var AC = window.AudioContext || window.webkitAudioContext, box = document.getElementById('heartbox');
  if (!AC || !box) return;
  var ctx = null, out = null, on = true, last = 0;
  var btn = document.createElement('button');
  btn.type = 'button'; btn.id = 'snd';
  btn.style.cssText = 'position:absolute;top:4px;right:0;z-index:2;border:1px solid var(--line);border-radius:999px;background:var(--panel);color:var(--text);font:600 13px/1 var(--body);padding:9px 13px;cursor:pointer';
  box.appendChild(btn);
  function label() { btn.textContent = on ? 'Sound on' : 'Sound off'; btn.setAttribute('aria-pressed', on); btn.style.opacity = on ? 1 : 0.6; }
  label();

  // Browsers allow sound only after a tap, so it is opened on the first one.
  function unlock() {
    if (!ctx) {
      ctx = new AC();
      out = ctx.createDynamicsCompressor(); out.connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume();
  }
  document.addEventListener('click', unlock);
  btn.addEventListener('click', function () { on = !on; label(); });

  // A falling low tone plus a quieter overtone, which is what a small phone speaker can still play.
  function thump(t, f, len, vol) {
    [[1, 1, 'sine'], [2, 0.5, 'triangle']].forEach(function (p) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = p[2];
      o.frequency.setValueAtTime(f * p[0], t);
      o.frequency.exponentialRampToValueAtTime(f * p[0] * 0.5, t + len);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol * p[1], t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g); g.connect(out);
      o.start(t); o.stop(t + len + 0.02);
    });
  }
  // Two soft falling notes when the session is over, for closed eyes.
  window.HeartChime = function () {
    if (!on || !ctx || ctx.state !== 'running') return;
    [[660, 0], [440, 0.9]].forEach(function (p) {
      var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + 0.05 + p[1];
      o.frequency.value = p[0];
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.4, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.5);
      o.connect(g); g.connect(out);
      o.start(t); o.stop(t + 2.6);
    });
  };
  (function watch() {
    var s = window.__pulse && window.__pulse.state;
    if (s && s.lastBeat !== last) {
      last = s.lastBeat;
      if (on && s.locked && ctx && ctx.state === 'running') {
        var t = ctx.currentTime + 0.005;
        thump(t, 120, 0.17, 0.9);
        thump(t + Math.min(0.34, 0.32 * s.period), 160, 0.12, 0.5);
        window.__beatsPlayed = (window.__beatsPlayed || 0) + 1;
      }
    }
    requestAnimationFrame(watch);
  })();
})();
