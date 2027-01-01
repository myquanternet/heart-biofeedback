/* The plans and results of the two studies, kept only in this browser: Study is about breathing, SoundStudy about sound.
   They never mix: each has its own plan, its own sessions and its own results. */
(() => {
  function book(key, rounds, kinds) {
    // every round holds all kinds, each round in its own random order, so that habit and tiredness are shared out evenly
    const draw = n => {
      const out = [];
      for (let r = 0; r < n; r++) { const k = Object.keys(kinds); for (let i = k.length - 1; i > 0; i--) { const j = Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296 * (i + 1)); [k[i], k[j]] = [k[j], k[i]]; } out.push(...k); }
      return out;
    };
    const fresh = () => ({ version: 1, begun: Date.now(), plan: draw(rounds), pace: null, shown: null, sessions: [], stopped: [] });
    let s = null; try { s = JSON.parse(localStorage.getItem(key)); } catch (e) {}
    if (!s || s.version !== 1) s = fresh();
    let kept = true; // false when the browser would not store it
    const store = () => { try { localStorage.setItem(key, JSON.stringify(s)); kept = true; } catch (e) { kept = false; } try { navigator.storage.persist().catch(() => {}); } catch (e) {} };
    const counted = () => s.sessions.filter(x => x.study);
    return {
      KINDS: kinds, get state() { return s; }, get kept() { return kept; }, get total() { return s.plan.length; }, counted,
      get next() { return s.plan[counted().length] || null; },        // a session that was stopped comes again as the same kind
      // how many sessions may be shown: all at the end or when the person asked for it; otherwise only those of an earlier, finished plan
      get seen() { const n = counted().length; return n >= s.plan.length || (s.live == null ? s.shown : s.live) ? n : s.upTo || 0; },
      get open() { return this.seen > 0; },
      add(x) { s.sessions.push(x); store(); }, stopped(x) { s.stopped.push(x); store(); },
      pace(p) { s.pace = p; store(); }, show() { s.shown = s.shown || Date.now(); s.live = true; store(); },
      more() { s.shown = s.shown || Date.now(); s.live = false; s.upTo = counted().length; s.plan.push(...draw(rounds)); store(); }, // the numbers have been seen by now, and the file says so
      restart() { const p = s.pace; s = fresh(); s.pace = p; store(); }
    };
  }
  window.Study = book('research-study', 3, {
    natural: ['Natural', 'No pace. You breathe as you like.'],
    fixed: ['Fixed', 'Six breaths a minute, timed by a clock.'],
    personal: ['Personal', 'The pace found for you, timed by a clock.'],
    heart: ['Heart-timed', 'Every breath is counted in your own heartbeats.']
  });
  window.SoundStudy = book('research-sound', 3, {
    binaural: ['Binaural', 'One tone in each ear. The beat arises in the listener.'],
    plain: ['Plain beat', 'Both ears hear the beat itself.'],
    none: ['No beat', 'One steady tone.']
  });
})();
