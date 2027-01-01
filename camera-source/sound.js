/* The sound of a camera session: a breathing sound in step with the ring, a soft voice that leads the breath and the body to rest,
   and, only if the person asks for it, their own heartbeat. The sounds themselves are made in calm.js. */
(function () {
  'use strict';
  var AC = window.AudioContext || window.webkitAudioContext, Calm = window.Calm;
  if (!AC || !Calm) return;
  var ctx = null, room = null, bells = null, theta = null, script = null, last = 0, turned = '', count = 0, from = 0, ended = false, on = false, half = 0;
  var log = window.__log = [];

  // Browsers allow sound only after a tap, so it is opened on the first one.
  document.addEventListener('click', function () {
    if (!ctx) ctx = new AC();
    if (ctx.state !== 'running') ctx.resume();
  });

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
      o.connect(g); g.connect(room.bed);
      o.start(t); o.stop(t + len + 0.02);
    });
  }
  function say(line) { log.push(line); room.say(line); }
  // The one thing worth saying about the reading itself, and only when it is good news.
  var praised = 0;
  function look(i, urgent) {
    var r = window.HeartGuide.now(performance.now()).score;
    if (urgent || r < 55 || praised && i - praised < 24) return null;
    praised = i; return 'follows';
  }
  // Two soft bowls when the session is over, and a word for those who closed their eyes.
  window.HeartChime = function () {
    if (!room) return;
    ended = true; if (bells) bells.stop(); if (theta) theta.stop(); theta = null;
    room.bowl(330, 0.3); room.bowl(264, 0.3, 1.6);
    var r = room; setTimeout(function () { if (room === r) say('end'); }, 3200);
  };
  function begin(now) {
    if (room) room.close();
    room = Calm.Room(ctx); ended = false; on = true; turned = ''; count = praised = 0; from = now;
    half = 30000 * (+(document.querySelector('#len [aria-checked="true"]') || { dataset: {} }).dataset.min || 10);
    bells = Calm.get('guide') === 'off' ? null : Calm.Bells(ctx, room.bed, 0.2);
    theta = Calm.get('theta') === 'on' ? Calm.Theta(ctx, room.out, 0.08) : null;
    script = Calm.Script(half > 150000 ? 2 : 1, look);
    if (Calm.get('voice') !== 'off') Calm.load(ctx, Calm.get('voice'));
    say('ring');
  }
  function finish() { on = false; if (theta) theta.stop(0.3); theta = null; if (!ended && room) { room.close(); room = null; } bells = null; }

  (function watch() {
    var now = performance.now(), s = window.__pulse && window.__pulse.state, runs = s && s.reason !== 'off' && s.reason !== 'starting';
    if (runs && !on && ctx && ctx.state === 'running') begin(now);
    if (!runs && on) finish();
    if (on && !document.hidden) {
      var b = window.HeartGuide.turn(now);
      if (b.kind !== turned && now - from > 5500 && (turned || b.kind === 'in' && b.left > 0.8 * b.len)) {   // the first sound waits for the voice, and for a whole in-breath
        if (turned && b.kind === 'in') count++;
        turned = b.kind;
        if (bells) bells.turn(b.kind, ctx.currentTime, b.left);
        var left = 2 * half - (now - from), line = left > 12000 && script(b.kind, count, now - from > 1.2 * half);
        if (line) say(line);
      }
      if (s.lastBeat !== last) {
        last = s.lastBeat;
        if (s.locked && Calm.get('heart') === 'on') {
          var t = ctx.currentTime + 0.005;
          thump(t, 120, 0.17, 0.36);
          thump(t + Math.min(0.34, 0.32 * s.period), 160, 0.12, 0.2);
        }
      }
    }
    requestAnimationFrame(watch);
  })();
  var btn = document.getElementById('sound');
  if (btn) Calm.settings(btn, { voice: ['deep', 'warm', 'off'], guide: ['bells', 'off'], heart: ['off', 'on'], theta: ['off', 'on'] });
})();
