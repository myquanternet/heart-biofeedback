/* The plan of the study and its results, kept only in this browser. */
window.Study = (() => {
  const KEY = 'research-study', ROUNDS = 3;
  const KINDS = {
    natural: ['Natural', 'No pace. You breathe as you like.'],
    fixed: ['Fixed', 'Six breaths a minute, timed by a clock.'],
    personal: ['Personal', 'The pace found for you, timed by a clock.'],
    heart: ['Heart-timed', 'Every breath is counted in your own heartbeats.']
  };
  // four kinds in every round, each round in its own random order, so that habit and tiredness are shared out evenly
  function plan() {
    const out = [];
    for (let r = 0; r < ROUNDS; r++) { const k = Object.keys(KINDS); for (let i = k.length - 1; i > 0; i--) { const j = Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296 * (i + 1)); [k[i], k[j]] = [k[j], k[i]]; } out.push(...k); }
    return out;
  }
  const fresh = () => ({ version: 1, begun: Date.now(), plan: plan(), pace: null, shown: null, sessions: [], stopped: [] });
  let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!s || s.version !== 1) s = fresh();
  let kept = true; // false when the browser would not store it
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); kept = true; } catch (e) { kept = false; } try { navigator.storage.persist().catch(() => {}); } catch (e) {} };
  const counted = () => s.sessions.filter(x => x.study);
  return {
    KINDS, get state() { return s; }, get kept() { return kept; }, get total() { return s.plan.length; }, counted,
    get next() { return s.plan[counted().length] || null; },        // a session that was stopped comes again as the same kind
    get open() { return !!s.shown || counted().length >= s.plan.length; },
    add(x) { s.sessions.push(x); store(); }, stopped(x) { s.stopped.push(x); store(); },
    pace(p) { s.pace = p; store(); }, show() { s.shown = Date.now(); store(); },
    restart() { const p = s.pace; s = fresh(); s.pace = p; store(); }
  };
})();
