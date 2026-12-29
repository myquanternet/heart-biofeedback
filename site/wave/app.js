const $ = id => document.getElementById(id);
const SETTLE = 14, REST = 31, SEA = 0.28;
const A0 = SETTLE + 5, A1 = A0 + REST, G0 = A1 + 14.5;
// The chosen length is the whole session, quiet parts included: the breathing with the waves (G0 to G1) takes what they leave.
const LENGTHS = [5, 10, 15];
let minutes = 10, G1, B0, B1;
try { const kept = +localStorage.getItem('chest-minutes'); if (LENGTHS.includes(kept)) minutes = kept; } catch (e) {}
function setLength(m) {
  minutes = m; B1 = m * 60; B0 = B1 - REST; G1 = B0 - 8;
  for (const b of document.querySelectorAll('#len button')) b.setAttribute('aria-checked', +b.dataset.min === m);
}
setLength(minutes);
const GUIDE = 'https://d2ol7oe51mr4n9.cloudfront.net/user_31gD2ozh82w9IncsJufZdRaVCuj/7d6c140f-7530-4707-b868-08b6f9b46c74.mp3';
// each line: where it starts in the recording, how long it is, and its words in case the recording cannot be loaded
const LINES = {
  lie: [0, 4.5, 'Lie on your back, and rest the phone on your chest.'], normal: [4.68, 2.2, 'Breathe as you normally do.'],
  waves: [7.07, 10.4, 'Now follow the waves. Breathe in as the wave rises, and out as it falls. Softly, into your belly.'],
  loosen: [17.66, 4.2, 'Loosen your jaw, your shoulders, and your hands.'], quiet: [22.04, 6.3, 'Now let your breath go quiet, by itself.'],
  heavy: [28.51, 5.8, 'Let your body be heavy, and still.'], move: [45.85, 4, 'Move the phone a little closer to the middle of your chest.'],
  letgo: [56.72, 4.3, 'With each breath out, let go a little more.'], follows: [61.16, 5.7, 'Good. Your heart is following your breath. Stay with it.'],
  deeper: [67.11, 5.9, 'Breathe a little deeper, slowly, into your belly.']
};
let ac, out, lock, timer, rows = [], on = false, mark = {}, running = false, gotEvent = false, sea = null, voice, follow = null, pace = null, sounded = [], cues = [], facts = {}, answers = {}, begun = 0;
const log = window.__log = [], guide = fetch(GUIDE).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
function beep(times) {
  for (let i = 0; i < times; i++) {
    const s = ac.currentTime + 0.05 + i * 0.45, o = ac.createOscillator(), g = ac.createGain();
    o.frequency.value = 880; o.connect(g); g.connect(out);
    g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.6, s + 0.02); g.gain.setValueAtTime(0.6, s + 0.25); g.gain.linearRampToValueAtTime(0, s + 0.3);
    o.start(s); o.stop(s + 0.32);
  }
  log.push('beep' + times);
}
function startSea() { sea = Session.Sea(ac, out, SEA); }
function stopSea() { if (sea) sea.stop(); sea = null; }
async function say(line) {
  log.push(line);
  const b = await voice; if (!running) return;
  if (!b) { try { const u = new SpeechSynthesisUtterance(LINES[line][2]); u.lang = 'en-GB'; u.rate = 0.85; u.volume = 0.8; speechSynthesis.speak(u); } catch (e) {} return; }
  const src = ac.createBufferSource(), g = ac.createGain(), [from, len] = LINES[line], t = ac.currentTime;
  src.buffer = b; g.gain.setValueAtTime(1.3, t); g.gain.setValueAtTime(1.3, t + len - 0.15); g.gain.linearRampToValueAtTime(0, t + len);
  src.connect(g); g.connect(out); src.start(t, from, len);
}
function onMotion(e) {
  const a = e.accelerationIncludingGravity, r = e.rotationRate || {};
  if (!a || a.x == null) return;
  gotEvent = true;
  if (!on) return;
  const row = [e.timeStamp, a.x, a.y, a.z, r.alpha || 0, r.beta || 0, r.gamma || 0]; rows.push(row);
  if (follow) follow.push(row);
}
// after the silent part: let the follower catch up, then sound every beat
function startHeart() {
  const first = rows.slice(mark.a0, mark.a1), gyro = first.some(r => r[4] || r[5] || r[6]);
  const clear = k => Wave.part(first, k).clear; mark.k = gyro && clear(4) >= clear(1) ? 4 : 1; mark.ks = gyro ? [4, 1] : [1];
  let live = false;
  follow = Session.Follower(mark.ks, (wait, T, real) => {
    if (!live) return;
    const late = (performance.now() - rows[rows.length - 1][0]) / 1000 + Math.min(0.35, ac.outputLatency || ac.baseLatency || 0), w = Math.max(0.005, wait - Math.max(0, Math.min(0.5, late)));
    Session.beat(ac, out, ac.currentTime + w, T);
    sounded.push([Math.round(performance.now() + w * 1000), Math.round(T * 1000), real ? 1 : 0]);
    if (pace) pace.beat((rows[rows.length - 1][0] - rows[mark.a0][0]) / 1000 + wait, T);
  });
  for (const r of rows.slice(mark.a0)) follow.push(r);
  live = true;
}
// seconds since the first reading, on the clock that the heartbeats are told in
const clock = () => (performance.now() - rows[mark.a0][0]) / 1000;
// where in the breathing a moment falls, from the waves that have been played so far
const breathing = () => Session.phase(pace.starts, pace.cycle);
// From the first wave on, the breath is counted in heartbeats: the sea rises for some beats and falls for some more,
// and the words on the screen turn with it. If the heartbeat is lost, the waves keep their last pace.
function startBreath() {
  const until = clock() + G1 - G0;
  pace = Session.Pacer(clock(), follow.period || 1, (turn, at, level, ease, i) => {
    const wait = Math.max(0.005, at - clock() - Math.min(0.35, ac.outputLatency || ac.baseLatency || 0));
    sea.set(level, ac.currentTime + wait, ease);
    if (turn) setTimeout(() => {
      if (!pace) return;
      $('title').textContent = turn === 'in' ? 'Breathe in' : 'Breathe out';
      if (turn === 'out') { if (i === 2) say('loosen'); else if (i >= 7 && i % 5 === 2 && at < until - 20) guideNow(i); }
    }, wait * 1000);
  });
  mark.starts = pace.starts; mark.turns = pace.turns; mark.counts = pace.counts;
}
// every fifth breath: look at the last forty seconds and say the one thing that would help resonance most, or nothing
function guideNow(i) {
  const now = rows[rows.length - 1][0], recent = rows.slice(-2700).filter(r => r[0] > now - 40000), said = c => cues.filter(x => x.cue === c).length, lastCue = cues.length ? cues[cues.length - 1].breath : 0;
  if (recent.length < 1500) return;
  const L = Session.live(recent.slice(-1300), mark.k), B = Session.breath(recent), t = (now - rows[mark.a0][0]) / 1000;
  const H = follow && follow.locked ? Session.swing(Session.recent(rows, mark.a0, follow.beats, t - 40, mark.k), breathing()) : null;
  let cue = null;
  if (!follow || !follow.locked) cue = said('move') < 2 ? 'move' : null; // the heartbeat is lost
  else if (L.moved > 0) cue = said('heavy') < 3 ? 'heavy' : null; // the body moved
  else if (B.depth > 0.15 && B.r > 0.6 && Math.abs(B.period / pace.cycle - 1) > 0.2) cue = said('waves') < 2 ? 'waves' : null; // breathing at another pace than the waves
  else if (H && H.score > Math.max(45, (mark.best || 0) + 8)) { cue = said('follows') < 3 ? 'follows' : null; mark.best = H.score; } // resonance is rising
  else if (H && H.swing < 3 && said('deeper') < 2) cue = 'deeper'; // the pulse hardly moves with the breath
  else if (i - lastCue >= 15) cue = 'letgo';
  if (cue && cues.length && cues[cues.length - 1].cue === cue && i - lastCue < 15) cue = null;
  mark.looks = (mark.looks || []).concat([[i, H && Math.round(H.score), H && +H.swing.toFixed(1), L.moved, +B.depth.toFixed(2), +B.period.toFixed(1), +B.r.toFixed(2), cue]]);
  if (cue) { cues.push({ breath: i, cue }); say(cue); }
}
// the heart on the stage: grey until there is a reading, then from red (low) to violet (the goal)
function tint(score) { const s = $('stage').style; s.setProperty('--s', score == null ? '0%' : '85%'); if (score != null) s.setProperty('--h', Math.round(2.8 * score)); }
// every two seconds of the guided part: the resonance of the last forty seconds colours the turning heart
function paint() {
  if (!follow.locked) return;
  const at = i => (rows[i][0] - rows[mark.a0][0]) / 1000, now = at(rows.length - 1), from = Math.max(now - 40, at(Math.min(mark.g0, rows.length - 1)));
  const H = now - from < 30 ? null : Session.swing(Session.recent(rows, mark.a0, follow.beats, from, mark.k), breathing());
  if (!H) return;
  mark.now = mark.now == null ? H.score : mark.now + 0.3 * (H.score - mark.now);
  tint(mark.now); (mark.live = mark.live || []).push([Math.round(now), Math.round(H.score)]);
}
// when the session is over, one question comes before the results, and after a yes three short ones, because such an
// experience fades fast and the score could colour the memory of it; the answers are kept with the session
function ask() { show('Did you enter a hypnagogic state during the session?'); $('ask').hidden = false; $('go').hidden = true; }
function answer(yes) {
  answers.hypnagogic = yes; $('ask').hidden = true;
  if (!yes) return reading();
  $('note').value = ''; for (const b of document.querySelectorAll('#more .pick button')) b.setAttribute('aria-checked', false);
  show('Before it fades', 'Skip whatever you like.'); $('more').hidden = false; scrollTo(0, 0);
}
function reading() {
  $('more').hidden = true; $('go').hidden = false; show('Reading your session');
  setTimeout(() => {
    result();
    const bpm = (facts.minutes || []).filter(Boolean).map(m => m.bpm).sort((p, q) => p - q);
    SessionHistory.add('chest', { at: begun, min: mark.minutes, score: facts.resonance == null ? null : facts.resonance, bpm: bpm.length ? Math.round(bpm[bpm.length >> 1]) : null, hrv: facts.hrvRest || null, asked: answers.hypnagogic, note: answers.note, itself: answers.itself, when: answers.when });
  }, 300);
}
function show(title, text, info) { $('title').textContent = title; $('text').textContent = text || ''; $('info').textContent = info || ''; }
function finish(quiet) {
  clearInterval(timer); running = false; on = false; follow = null; pace = null; window.removeEventListener('devicemotion', onMotion);
  if (lock) { lock.release().catch(() => {}); lock = null; }
  document.body.classList.remove('run');
  if (quiet) { tint(100); stopSea(); out.disconnect(); try { speechSynthesis.cancel(); } catch (e) {} }
  $('big').hidden = true; $('len').hidden = !quiet; $('go').textContent = 'Try again';
}
async function start() {
  ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); out = ac.createDynamicsCompressor(); out.connect(ac.destination);
  voice = voice || guide.then(b => b && ac.decodeAudioData(b)).catch(() => null);
  if (!window.DeviceMotionEvent) return show('This device has no motion sensor', 'Open this page on a phone.');
  if (DeviceMotionEvent.requestPermission) {
    let ok = 'denied'; try { ok = await DeviceMotionEvent.requestPermission(); } catch (e) {}
    if (ok !== 'granted') return show('Motion access is off', 'Allow motion sensors for this site in your browser, then reload the page.');
  }
  try { lock = await navigator.wakeLock.request('screen'); } catch (e) {}
  running = true; gotEvent = false; rows = []; mark = { minutes }; sounded = []; cues = []; facts = {}; answers = {}; $('len').hidden = $('save').hidden = $('intro').hidden = $('ask').hidden = $('more').hidden = true; begun = Date.now(); document.body.classList.remove('done'); document.body.classList.add('run'); tint(null); scrollTo(0, 0); $('heart').hidden = $('bentov').hidden = $('mins').hidden = true; $('big').hidden = false; $('go').textContent = 'Stop';
  window.addEventListener('devicemotion', onMotion);
  show('Lie down, phone on your chest', 'Listen for the voice.'); say('lie');
  const steps = [
    [3, () => { if (!gotEvent) { finish(true); show('No motion readings', 'This browser is not sharing the motion sensor. Try Chrome or Safari on a phone.'); } }],
    [SETTLE, () => { beep(1); show('Breathe normally', 'Stay still.'); }],
    [SETTLE + 0.8, () => say('normal')],
    [A0, () => { on = true; mark.a0 = rows.length; }],
    [A1, () => { mark.a1 = rows.length; show('Follow the waves', 'In through the nose as the wave rises. Out slowly as it falls. Keep it soft, in the belly.'); say('waves'); }]
  ];
  steps.push([G0, () => { mark.g0 = rows.length; startSea(); startHeart(); startBreath(); }]);
  steps.push([G1, () => { mark.g1 = rows.length; follow = null; pace = null; stopSea(); show('Let your breath go quiet', 'Stop counting. Stay still.'); say('quiet'); }]);
  steps.push([B0, () => { mark.b0 = rows.length; }]);
  steps.push([B1, () => { finish(false); beep(2); ask(); }]);
  const t0 = performance.now(); let next = 0, look = 0;
  timer = setInterval(() => {
    const s = (performance.now() - t0) / 1000, left = Math.max(0, Math.ceil(B1 - s));
    $('big').textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
    while (running && next < steps.length && s >= steps[next][0]) steps[next++][1]();
    if (running && pace) pace.tick(clock());
    if (running && follow && s >= look) { look = s + 2; paint(); }
  }, 50);
}
function result() {
  const guided = rows.slice(mark.g0, mark.g1), r = Math.round, mid = a => a.slice().sort((p, q) => p - q)[a.length >> 1];
  $('len').hidden = false; $('save').hidden = rows.length < 600; document.body.classList.add('done'); scrollTo(0, 0);
  if (guided.length < 1200) return show('Too few readings', 'Keep the screen on and this page open during the session.');
  const off = (rows[mark.g0][0] - rows[mark.a0][0]) / 1000, S = (mark.starts || []).map(t => t - off), U = (mark.turns || []).map(t => t - off);
  const M = window.__minutes = Session.minutes(guided, mark.ks, mark.k, Session.phase(S, 10)), ok = M.map((m, i) => m && { i, ...m }).filter(Boolean);
  facts = { minutes: M, beats: M.beats.map(b => [+b.t.toFixed(3), b.real ? 1 : 0]) };
  if (ok.length < Math.min(3, M.length)) return show('Your heartbeat was not clear enough', 'Move the phone slightly to the left of the breastbone, on thin clothing, and try again.');
  // the score of the session is its middle minute, so one very good or very poor minute does not decide it
  const score = facts.resonance = r(mid(ok.map(m => m.score))), top = ok.reduce((p, q) => q.score > p.score ? q : p);
  // at rest, before the waves: slow breathing raises the number by itself. The two minutes only help to time the beats.
  let hrv = null; try { hrv = Session.hrv(rows.slice(mark.a0).filter(x => x[0] < rows[mark.a0][0] + 120000), mark.ks, 0, (rows[mark.a1][0] - rows[mark.a0][0]) / 1000); } catch (e) {}
  facts.hrvRest = hrv && r(hrv);
  let wave = 'Not clear';
  try {
    const R = Wave.compare(rows.slice(mark.a0, mark.a1), rows.slice(mark.b0));
    if (R.felt) { wave = r(R.b.smooth) + ' of 100'; facts.wave = { score: [R.a.smooth, R.b.smooth], perSecond: [R.a.hz, R.b.hz], size: [R.a.size, R.b.size], clear: [R.a.clear, R.b.clear], sensor: R.name }; }
  } catch (e) {}
  $('pic').style.setProperty('--h', r(2.8 * score)); $('pic').style.setProperty('--beat', (60 / ok[ok.length - 1].bpm).toFixed(2) + 's');
  $('dot').style.setProperty('--at', score + '%'); $('scale').setAttribute('aria-label', 'Resonance: ' + score + ' of 100');
  show('Resonance: ' + score + ' of 100',
    (score >= 70 ? 'Your heart follows your breath strongly and steadily.' : score >= 40 ? 'Your heart follows your breath. With practice the swing often gets bigger and steadier.' : 'Your heart follows your breath only a little so far. This often grows with practice.') + ' Your strongest minute was minute ' + (top.i + 1) + ' (' + r(top.score) + ').',
    ok.length < M.length ? 'In ' + (M.length - ok.length) + ' of ' + M.length + ' minutes the heartbeat was not clear, so they are left out.' : '');
  row('b1', r(mid(ok.map(m => m.swing))) + ' bpm', 'Rise and fall with each breath');
  row('b2', r(100 * mid(ok.map(m => m.steady))) + '%', 'How closely it keeps to the breath');
  row('b3', r(ok[0].bpm) + ' → ' + r(ok[ok.length - 1].bpm) + ' bpm', 'First and last minute');
  row('b5', hrv ? r(hrv) + ' ms' : 'Not clear', hrv ? 'Half a minute before the waves. Rough: compare weeks, not days' : 'Too few beats were timed well enough');
  row('b4', wave, 'Experimental: probably too fine for this phone to see');
  $('heart').hidden = $('bentov').hidden = $('mins').hidden = false;
  line('m1', 'v1', M, 'score', 30, '', '#b79bff');
  $('best').textContent = 'Minute ' + (top.i + 1) + ', your strongest: the waves (shaded) and your pulse (line)';
  pulse($('c1'), M.beats, top.i, S, U);
}
function row(id, value, note) { const d = $(id), n = document.createElement('small'); d.textContent = value; n.textContent = note; d.append(n); }
const good = (M, key) => M.map((m, i) => m && m[key] != null ? { i, v: m[key] } : null).filter(Boolean);
function line(id, label, M, key, span, unit, color) {
  const c = $(id), p = good(M, key), d = devicePixelRatio || 1, w = c.width = c.clientWidth * d, h = c.height = c.clientHeight * d, k = c.getContext('2d');
  $(label).textContent = p.length ? p[0].v.toFixed(0) + ' → ' + p[p.length - 1].v.toFixed(0) + unit : 'not clear';
  if (!p.length) return;
  let lo = Math.min(...p.map(q => q.v)), hi = Math.max(...p.map(q => q.v)); const mid = (lo + hi) / 2, half = Math.max(span, hi - lo) / 2;
  const X = i => 8 * d + (w - 16 * d) * (M.length > 1 ? i / (M.length - 1) : 0.5), Y = v => h / 2 - (v - mid) / half * (h / 2 - 8 * d);
  k.strokeStyle = k.fillStyle = color; k.lineWidth = 2 * d; k.lineJoin = 'round';
  k.beginPath(); p.forEach((q, n) => n && q.i === p[n - 1].i + 1 ? k.lineTo(X(q.i), Y(q.v)) : k.moveTo(X(q.i), Y(q.v))); k.stroke();
  for (const q of p) { k.beginPath(); k.arc(X(q.i), Y(q.v), 3.5 * d, 0, 7); k.fill(); }
}
// one minute of the session: the waves as they were played, as a soft shape, and the pulse as a line over it
function pulse(c, beats, minute, S, U) {
  const d = devicePixelRatio || 1, w = c.width = c.clientWidth * d, h = c.height = c.clientHeight * d, k = c.getContext('2d'), t0 = minute * 60;
  const X = t => (t - t0) / 60 * w, level = t => {
    let i = S.length - 1; while (i > 0 && S[i] > t) i--;
    const a = S[i], b = U[i] > a ? U[i] : a + 4, e = S[i + 1] > b ? S[i + 1] : b + 6, u = t < a ? 0 : t < b ? (t - a) / (b - a) : Math.max(0, 1 - (t - b) / (e - b));
    return u * u * (3 - 2 * u);
  };
  k.fillStyle = '#b79bff33'; k.beginPath(); k.moveTo(0, h);
  for (let i = 0; i <= 240; i++) k.lineTo(X(t0 + i / 4), h * 0.96 - level(t0 + i / 4) * h * 0.82);
  k.lineTo(w, h); k.fill();
  let pts = []; for (let i = 1; i < beats.length; i++) if (beats[i].real && beats[i - 1].real) { const t = (beats[i].t + beats[i - 1].t) / 2; if (t >= t0 && t <= t0 + 60) pts.push([t, 60 / (beats[i].t - beats[i - 1].t)]); }
  const typical = pts.map(p => p[1]).sort((p, q) => p - q)[pts.length >> 1]; pts = pts.filter(p => Math.abs(p[1] / typical - 1) < 0.25);
  if (pts.length < 2) return;
  const lo = Math.min(...pts.map(p => p[1])), hi = Math.max(...pts.map(p => p[1])), Y = v => h * 0.9 - (v - lo) / (hi - lo || 1) * h * 0.8;
  k.strokeStyle = '#ff8f8f'; k.lineWidth = 2 * d; k.lineJoin = 'round'; k.beginPath();
  pts.forEach((p, i) => i && p[0] - pts[i - 1][0] < 2.2 ? k.lineTo(X(p[0]), Y(p[1])) : k.moveTo(X(p[0]), Y(p[1]))); k.stroke();
}
// the whole session as one small zip file, made on the phone
async function zip(name, text) {
  const raw = new TextEncoder().encode(text), nm = new TextEncoder().encode(name); let data = raw, how = 0, crc = -1;
  for (const b of raw) { crc ^= b; for (let k = 0; k < 8; k++) crc = crc >>> 1 ^ (crc & 1 ? 0xedb88320 : 0); } crc = ~crc >>> 0;
  try { data = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); how = 8; } catch (e) {}
  const head = (sig, mid, end) => { const v = new DataView(new ArrayBuffer(end)); v.setUint32(0, sig, true); let p = 4; if (mid) { v.setUint16(p, 20, true); p += 2; } v.setUint16(p, 20, true); v.setUint16(p + 4, how, true); v.setUint16(p + 8, 0x5c21, true); v.setUint32(p + 10, crc, true); v.setUint32(p + 14, data.length, true); v.setUint32(p + 18, raw.length, true); v.setUint16(p + 22, nm.length, true); return v; };
  const L = head(0x04034b50, false, 30), C = head(0x02014b50, true, 46), E = new DataView(new ArrayBuffer(22));
  E.setUint32(0, 0x06054b50, true); E.setUint16(8, 1, true); E.setUint16(10, 1, true); E.setUint32(12, 46 + nm.length, true); E.setUint32(16, 30 + nm.length + data.length, true);
  return new Blob([L, nm, data, C, nm, E], { type: 'application/zip' });
}
$('save').onclick = async () => {
  const t0 = rows[0][0], b = $('save'); b.disabled = true;
  const text = JSON.stringify({ version: 8, saved: new Date().toISOString(), columns: 'ms,ax,ay,az,gx,gy,gz', mark, cues, facts, answers, sounded: sounded.map(x => [Math.round(x[0] - t0), x[1], x[2]]), rows: rows.map(r => r.map((v, i) => i ? +v.toFixed(3) : +(v - t0).toFixed(1))) });
  const a = document.createElement('a'); a.href = URL.createObjectURL(await zip('session.json', text)); a.download = 'body-wave-' + new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-') + '.zip';
  document.body.append(a); a.click(); a.remove(); b.disabled = false; b.textContent = 'Saved to downloads'; setTimeout(() => { b.textContent = 'Save data'; }, 4000);
};
for (const b of document.querySelectorAll('#len button')) b.onclick = () => { setLength(+b.dataset.min); try { localStorage.setItem('chest-minutes', minutes); } catch (e) {} };
for (const b of document.querySelectorAll('#more .pick button')) b.onclick = () => {
  const pick = b.parentNode, was = b.getAttribute('aria-checked') === 'true'; // a second tap takes the choice back
  for (const o of pick.children) o.setAttribute('aria-checked', o === b && !was);
  if (was) delete answers[pick.dataset.key]; else answers[pick.dataset.key] = b.textContent;
};
$('see').onclick = () => { const note = $('note').value.trim(); if (note) answers.note = note; reading(); };
$('yes').onclick = () => answer(true); $('no').onclick = () => answer(false);
$('go').onclick = () => { if (running) { finish(true); show('Stopped', 'Tap Try again when you are ready.'); } else start(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && running) { finish(true); show('Stopped', 'The page has to stay open during the test.'); } });
