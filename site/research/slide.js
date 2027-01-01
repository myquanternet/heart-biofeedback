/* The sound of the sound test: a beat that slides from 10 to 7 a second and then stays there. Three versions with the same pitch,
   the same loudness in each ear and the same length. Only the beat differs:
     binaural  one tone in each ear, a few hertz apart. Neither ear gets a beat; it arises in the listener, so headphones are needed.
     plain     the same two tones mixed before they reach the ears, so that both ears hear the beat itself.
     none      one steady tone in both ears. */
window.Slide = (() => {
  const PITCH = 250, FROM = 10, TO = 7, VOLUME = 0.08;
  // kind; at: when it starts on the clock of ac; slide and total in seconds
  function start(ac, to, kind, at, slide, total) {
    const join = ac.createChannelMerger(2), g = ac.createGain(), src = [], end = at + total;
    const tone = (sign, ears, vol) => {
      const o = ac.createOscillator(), v = ac.createGain(); o.frequency.setValueAtTime(PITCH + sign * FROM / 2, at); o.frequency.linearRampToValueAtTime(PITCH + sign * TO / 2, at + slide);
      v.gain.value = vol; o.connect(v); for (const e of ears) v.connect(join, 0, e); o.start(at); o.stop(end + 1); src.push(o);
    };
    if (kind === 'binaural') { tone(-1, [0], VOLUME); tone(1, [1], VOLUME); }
    else if (kind === 'plain') { tone(-1, [0, 1], VOLUME / Math.SQRT2); tone(1, [0, 1], VOLUME / Math.SQRT2); } // two tones at 0.71 carry the same energy as one
    else tone(0, [0, 1], VOLUME);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + 10); g.gain.setValueAtTime(1, end - 15); g.gain.linearRampToValueAtTime(0, end);
    join.connect(g); g.connect(to);
    return { stop() { const t = ac.currentTime; if (t >= end) return; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.5); for (const o of src) o.stop(t + 4); } };
  }
  // a short tone in one ear (0 left, 1 right), to check the headphones
  function ear(ac, side) {
    const o = ac.createOscillator(), g = ac.createGain(), join = ac.createChannelMerger(2), t = ac.currentTime + 0.05;
    o.frequency.value = PITCH; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(VOLUME, t + 0.1); g.gain.setValueAtTime(VOLUME, t + 1.3); g.gain.linearRampToValueAtTime(0, t + 1.6);
    o.connect(g); g.connect(join, 0, side); join.connect(ac.destination); o.start(t); o.stop(t + 1.7);
  }
  return { start, ear, FROM, TO, PITCH };
})();
