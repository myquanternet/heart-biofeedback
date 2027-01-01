/* Version 2: everything a person hears, shared by both apps. A soft low voice, a high bell for the in-breath and a low
   one for the out-breath, and a bowl instead of beeps. The heartbeat is silent unless the person turns it on. */
window.Calm = (function () {
  'use strict';
  // each line: where it starts in the recording and how long it is, for each voice; and its words in case the recording cannot be loaded
  var VOICES = {
    deep: { url: 'https://d2ol7oe51mr4n9.cloudfront.net/user_31gD2ozh82w9IncsJufZdRaVCuj/d22ac852-0b8d-4a62-b523-5a84935ab0fa.mp3', at: {
      'arrive': [0.3, 2.41], 'normal': [3.06, 3.73], 'tones': [7.14, 10.53], 'in': [18.02, 1.14], 'out': [19.51, 1.39], 'in2': [21.25, 1.33], 'out2': [22.93, 1.9],
      'face': [25.18, 1.75], 'jaw': [27.28, 2.0], 'shoulders': [29.63, 1.87], 'arms': [31.85, 2.79], 'belly': [34.99, 2.12], 'legs': [37.46, 3.36], 'whole': [41.17, 2.89],
      'ease': [44.41, 1.89], 'wander': [46.65, 5.92], 'nowhere': [52.92, 2.41], 'nothing': [55.68, 3.61], 'follows': [59.64, 2.28], 'deeper': [62.27, 3.84], 'heavy': [66.46, 3.17],
      'move': [69.98, 5.47], 'again': [75.8, 2.28], 'quiet': [78.43, 4.82], 'end': [83.6, 6.05], 'ring': [90.0, 3.68], 'lie': [94.03, 4.9], 'letgo': [99.28, 5.41], 'bells': [105.55, 12.1]
    } },
    warm: { url: 'https://d2ol7oe51mr4n9.cloudfront.net/user_31gD2ozh82w9IncsJufZdRaVCuj/b644be5a-68a3-4bdd-b2c3-cc423fc69340.mp3', at: {
      'arrive': [0.3, 3.25], 'normal': [3.9, 5.3], 'tones': [9.55, 12.73], 'in': [22.63, 1.1], 'out': [24.08, 1.73], 'in2': [26.16, 1.48], 'out2': [27.99, 2.88],
      'face': [31.22, 1.88], 'jaw': [33.45, 2.06], 'shoulders': [35.86, 2.13], 'arms': [38.34, 3.5], 'belly': [42.19, 2.14], 'legs': [44.68, 4.58], 'whole': [49.61, 3.46],
      'ease': [53.42, 2.39], 'wander': [56.16, 6.0], 'nowhere': [62.51, 2.35], 'nothing': [65.21, 4.84], 'follows': [70.4, 2.7], 'deeper': [73.45, 4.62], 'heavy': [78.42, 4.29],
      'move': [83.06, 6.28], 'again': [89.69, 2.97], 'quiet': [93.01, 6.84], 'end': [100.2, 8.16], 'ring': [108.71, 4.34], 'lie': [113.4, 5.42], 'letgo': [119.17, 5.56], 'bells': [125.59, 11.9]
    } }
  };
  var WORDS = {
    lie: 'Lie on your back, and rest the phone on your chest.', arrive: 'There is nothing to get right here.', normal: 'For now, just breathe as you normally do.',
    tones: 'In a moment, you will hear a soft sound. When it rises, breathe in. When it falls, breathe out.',
    bells: 'In a moment, you will hear two soft bells. With the high bell, breathe in. With the low bell, breathe out.',
    'in': 'Breathe in.', out: 'And breathe out.', in2: 'Softly in.', out2: 'And slowly out.',
    face: 'Let your face soften.', jaw: 'Let your jaw loosen.', shoulders: 'Let your shoulders sink.', arms: 'Let your arms and hands grow heavy.',
    belly: 'Let your belly be soft.', legs: 'Let your legs rest, heavy and warm.', whole: 'Your whole body is resting now.',
    letgo: 'With each breath out, let go a little more.', ease: 'Let the breath come easily.', wander: 'If your mind wanders, that is fine. Come back to the sound.',
    nowhere: 'There is nowhere you need to be.', nothing: 'Nothing to do. Only this breath.', follows: 'Your heart is following your breath.',
    deeper: 'Let the breath drop low, into your belly.', heavy: 'Let your body be still, and heavy.',
    move: 'If you like, move the phone a little closer to the middle of your chest.', again: 'Let us breathe together again.',
    quiet: 'Now let the sound go, and let your breath be as it is.', end: 'The session is over. Take your time, and move when you are ready.',
    ring: 'Get comfortable, and rest your eyes on the ring.'
  };
  var CHOICES = {
    voice: ['Voice', [['deep', 'Deep'], ['warm', 'Warm'], ['off', 'Off']]],
    guide: ['Breathing sound', [['bells', 'Soft bells'], ['sea', 'Sea waves'], ['off', 'Off']]],
    heart: ['Heartbeat', [['off', 'Off'], ['on', 'On']]],
    theta: ['7 Hz binaural background', [['off', 'Off'], ['on', 'On']], 'Needs stereo headphones, one in each ear.']
  };
  function get(key) {
    var all = CHOICES[key][1].map(function (c) { return c[0]; }), v = null;
    try { v = localStorage.getItem('calm-' + key); } catch (e) {}
    return all.indexOf(v) >= 0 ? v : all[0];
  }
  function set(key, v) { try { localStorage.setItem('calm-' + key, v); } catch (e) {} }

  var files = {}, decoded = {};
  function load(ac, name) {
    if (!files[name]) files[name] = fetch(VOICES[name].url).then(function (r) { return r.ok ? r.arrayBuffer() : null; }).catch(function () { return null; });
    if (ac && !decoded[name]) decoded[name] = files[name].then(function (b) { return b && ac.decodeAudioData(b); }).catch(function () { return null; });
    // a failed download is tried again the next time
    return ac ? decoded[name].then(function (b) { if (!b) files[name] = decoded[name] = null; return b; }) : files[name];
  }

  /* One session's sound: everything goes through one soft limiter, and the breathing sound steps back while the voice speaks. */
  function Room(ac) {
    var out = ac.createDynamicsCompressor(), bed = ac.createGain(), voice = null, open = true, busy = 0;
    out.threshold.value = -10; out.ratio.value = 12; out.connect(ac.destination); bed.connect(out);   // it only catches peaks, so that a swell stays a swell
    return {
      out: out, bed: bed,
      say: function (line, vol) {
        var name = get('voice'); if (name === 'off') return;
        load(ac, name).then(function (b) {
          if (!open) return;
          if (!b) {
            try { var u = new SpeechSynthesisUtterance(WORDS[line]); u.lang = 'en-GB'; u.rate = 0.75; u.pitch = 0.7; u.volume = 0.6; speechSynthesis.speak(u); } catch (e) {}
            return;
          }
          var at = VOICES[name].at[line], src = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + 0.03, end = t + at[1], v = 1.4 * (vol || 1);
          if (voice && busy > t) { voice.gain.cancelScheduledValues(t); voice.gain.setTargetAtTime(0, t, 0.08); }   // never two lines at once
          src.buffer = b; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.04);
          g.gain.setValueAtTime(v, end - 0.12); g.gain.linearRampToValueAtTime(0, end);
          src.connect(g); g.connect(out); src.start(t, at[0], at[1]); voice = g; busy = end;
          bed.gain.cancelScheduledValues(t); bed.gain.setTargetAtTime(0.4, t, 0.2); bed.gain.setTargetAtTime(1, end, 0.6);
        });
      },
      /* a small bowl: a few pure tones that start softly and ring out */
      bowl: function (f, vol, wait) {
        var t = ac.currentTime + 0.05 + (wait || 0);
        [[1, 1, 4.5], [2.01, 0.45, 3.2], [2.76, 0.16, 2]].forEach(function (p) {
          var o = ac.createOscillator(), g = ac.createGain();
          o.frequency.value = f * p[0]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * p[1], t + 0.09); g.gain.setTargetAtTime(0, t + 0.09, p[2] / 4);
          o.connect(g); g.connect(out); o.start(t); o.stop(t + p[2] * 1.6);
        });
      },
      close: function () {
        open = false; var t = ac.currentTime;
        if (voice) { voice.gain.cancelScheduledValues(t); voice.gain.setTargetAtTime(0, t, 0.1); }
        bed.gain.cancelScheduledValues(t); bed.gain.setTargetAtTime(0, t, 0.25);
        try { speechSynthesis.cancel(); } catch (e) {}
        setTimeout(function () { out.disconnect(); }, 1500);
      }
    };
  }

  /* The breathing sound: a soft bell at each turn of the breath, a high one for in and a low one for out, and quiet air that lasts
     as long as the breath does. The air grows through the in-breath; through the out-breath it is darker and dies away. Nothing in it
     slides in pitch or holds a loud note: the first sound of version 2 climbed and sank, and people heard a siren.
     turn(kind, at, len): the breath turns at this moment ('in' or 'out') and is expected to last len seconds. */
  function Bells(ac, to, vol) {
    var sr = ac.sampleRate, buf = ac.createBuffer(1, 6 * sr, sr), d = buf.getChannelData(0), now = [], cut = ac.createBiquadFilter();
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // below this a phone speaker gives no sound but still shakes the phone, and the chest app reads the heart from that movement
    cut.type = 'highpass'; cut.frequency.value = 190; cut.connect(to);
    function hush(at, ease) { now.forEach(function (n) { n.fade.gain.setTargetAtTime(0, at, ease); n.src.forEach(function (s) { s.stop(at + 8 * ease); }); }); now = []; }
    return {
      turn: function (kind, at, len) {
        var up = kind === 'in', fade = ac.createGain(), air = ac.createGain(), band = ac.createBiquadFilter(), n = ac.createBufferSource(), src = [n], g = air.gain;
        at = Math.max(at, ac.currentTime + 0.01); len = Math.max(2, len);
        hush(at, 0.5);                                            // the last bell melts into this one
        fade.gain.value = 1; fade.connect(cut);
        // how many times the ground note, how loud, and how long it rings. The two bells are an exact fifth apart (3 to 2), and every
        // part is a whole multiple, so that nothing in them lies close together and throbs: a throb feels like a heartbeat
        [[1, 1, 1.5], [2, up ? 0.22 : 0.3, 0.9], [3, up ? 0.05 : 0.1, 0.5]].forEach(function (p) {
          var o = ac.createOscillator(), e = ac.createGain(), v = vol * p[1] * (up ? 0.9 : 1.1);
          o.frequency.value = (up ? 392.4 : 261.6) * p[0];
          e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(v, at + 0.08); e.gain.setTargetAtTime(0, at + 0.08, p[2]);   // a felt mallet, not a strike
          o.connect(e); e.connect(fade); o.start(at); o.stop(at + 0.08 + 8 * p[2]); src.push(o);
        });
        n.buffer = buf; n.loop = true; band.type = 'bandpass'; band.Q.value = 0.7; band.frequency.value = up ? 1300 : 480;
        g.setValueAtTime(0, at);
        if (up) { g.linearRampToValueAtTime(vol * 0.5, at + 0.85 * len); g.linearRampToValueAtTime(0, at + len); }
        else { g.linearRampToValueAtTime(vol * 0.75, at + 0.2 * len); g.linearRampToValueAtTime(0, at + 0.93 * len); }
        n.connect(band); band.connect(air); air.connect(fade); n.start(at); n.stop(at + len + 4);
        now.push({ fade: fade, src: src });
      },
      stop: function () { hush(ac.currentTime, 0.5); }
    };
  }

  /* The 7 Hz background: one steady quiet tone in the left ear and another, 7 Hz higher, in the right. Neither ear hears a beat;
     it arises in the listener, so it needs stereo headphones. Through a loudspeaker the two would mix in the air into a real throb,
     which could also shake a phone on the chest, so it is off unless the person chooses it. Both tones lie below the breathing
     sound (261 Hz and up), so that the two do not beat against each other. */
  var LEFT = 146.5, BEAT = 7;
  function Theta(ac, to, vol, rise) {
    var join = ac.createChannelMerger(2), g = ac.createGain(), t = ac.currentTime, src = [LEFT, LEFT + BEAT].map(function (f, ear) {
      var o = ac.createOscillator(); o.frequency.value = f; o.connect(join, 0, ear); o.start(t); return o;
    });
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (rise || 8)); join.connect(g); g.connect(to);
    return { stop: function (ease) { var t = ac.currentTime; ease = ease || 1.5; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, ease); src.forEach(function (o) { o.stop(t + 6 * ease); }); } };
  }

  /* What the voice says, breath by breath. First only the breathing itself, then once through the body, and after that less and less.
     every: 1 leads through the body on every breath, 2 on every other one, with "softly in, and slowly out" between.
     look(urgent) may answer with a line that fits the moment. ask(turn, i, late) gives the line for this turn of breath i, or null. */
  function Script(every, look) {
    var body = ['face', 'jaw', 'shoulders', 'arms', 'belly', 'legs', 'whole'], rest = ['ease', 'letgo', 'nowhere', 'wander', 'nothing'], b = 0, r = 0, last = 0, lead = -9;
    return function (turn, i, late) {
      var soft = turn === 'in' ? 'in2' : 'out2', c;
      if (i < 3) return turn;
      if (i === 3 || i > lead && i <= lead + 2) return soft;
      if (i === lead) return null;
      if (turn === 'out' && i > 6 && (c = look(i, true))) { last = i; return c; }
      if (b < body.length) {
        if ((i - 4) % every) return soft;
        if (turn === 'in') return null;
        last = i; return body[b++];
      }
      if (turn === 'in' || i - last < (late ? 5 : 3)) return null;
      last = i; c = look(i, false);
      if (c === 'again') lead = i;                                // the breath has wandered off: lead it for two breaths
      return c || rest[r++ % rest.length];
    };
  }

  /* The small window with the choices. keys: which ones this app offers, with the values it knows. */
  var ac = null, trial = null, drone = null;
  function silence() { if (drone) drone.stop(0.1); if (trial) trial.close(); drone = trial = null; }
  function sample(key, v) {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
    silence();
    if (v === 'off' || key === 'heart') return;
    var room = trial = Room(ac);
    if (key === 'voice') room.say('arrive');
    if (key === 'theta') drone = Theta(ac, room.out, 0.08, 1.5);
    if (key === 'guide' && v === 'bells') { var t = Bells(ac, room.bed, 0.2), a = ac.currentTime + 0.1; t.turn('in', a, 3.5); setTimeout(function () { if (trial === room) t.turn('out', a + 3.5, 5); }, 3300); setTimeout(t.stop, 9000); }
  }
  function settings(button, offer) {
    var box = document.createElement('dialog'), style = document.createElement('style');
    style.textContent = '#calm{width:min(100% - 32px,380px);border:1px solid #322d3d;border-radius:20px;background:#17141d;color:#ece8f2;padding:20px;font:400 17px/1.35 "Assistant",system-ui,sans-serif;text-align:left}' +
      '#calm::backdrop{background:rgba(7,6,10,.7)}#calm p{margin:0 0 8px;max-width:none}#calm div{display:flex;gap:8px;margin:0 0 18px}' +
      '#calm small{display:block;color:#a39cb1;font-size:14px}#calm button{appearance:none;flex:1;border:0;border-radius:999px;background:transparent;color:#a39cb1;box-shadow:inset 0 0 0 1.5px #453d55;font:600 16px/1.1 "Assistant",system-ui,sans-serif;padding:14px 6px;cursor:pointer}' +
      '#calm button[aria-checked="true"]{background:#b79bff;color:#140a26;box-shadow:none}#calm .done{width:100%;color:#ece8f2}';
    box.id = 'calm'; box.setAttribute('aria-label', 'Sound'); document.head.append(style);
    Object.keys(offer).forEach(function (key) {
      var p = document.createElement('p'), row = document.createElement('div'), now = get(key);
      if (offer[key].indexOf(now) < 0) now = offer[key][0];
      p.textContent = CHOICES[key][0]; if (CHOICES[key][2]) { var hint = document.createElement('small'); hint.textContent = CHOICES[key][2]; p.append(hint); } row.setAttribute('role', 'radiogroup'); row.setAttribute('aria-label', CHOICES[key][0]);
      CHOICES[key][1].forEach(function (c) {
        if (offer[key].indexOf(c[0]) < 0) return;
        var b = document.createElement('button'); b.type = 'button'; b.textContent = c[1]; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', c[0] === now);
        b.onclick = function () { set(key, c[0]); for (var i = 0; i < row.children.length; i++) row.children[i].setAttribute('aria-checked', row.children[i] === b); sample(key, c[0]); };
        row.append(b);
      });
      box.append(p, row);
    });
    var done = document.createElement('button'); done.type = 'button'; done.className = 'done'; done.textContent = 'Done'; done.onclick = function () { box.close(); };
    box.append(done); box.onclose = silence;
    document.body.append(box); button.onclick = function () { box.showModal(); };
  }
  if (get('voice') !== 'off') load(null, get('voice'));
  return { get: get, load: load, Room: Room, Bells: Bells, Theta: Theta, Script: Script, settings: settings, VOICES: VOICES, WORDS: WORDS };
})();
