const $ = id => document.getElementById(id);
const SETTLE = 14, REST = 31, SEA = 0.28, BELLS = 0.2;
const A0 = SETTLE + 7.5, A1 = A0 + REST, G0 = A1 + 14.5;
// The chosen length is the whole session, quiet parts included: the breathing with the waves (G0 to G1) takes what they leave.
const LENGTHS = [5, 10, 15];
let minutes = 10, G1, B0, B1;
try { const kept = +localStorage.getItem('chest-minutes'); if (LENGTHS.includes(kept)) minutes = kept; } catch (e) {}
function setLength(m) {
  minutes = m; B1 = m * 60; B0 = B1 - REST; G1 = B0 - 8;
  for (const b of document.querySelectorAll('#len button')) b.setAttribute('aria-checked', +b.dataset.min === m);
}
setLength(minutes);
let ac, room, lock, timer, rows = [], on = false, mark = {}, running = false, gotEvent = false, sea = null, theta = null, script = null, follow = null, pace = null, sounded = [], cues = [], facts = {}, answers = {}, begun = 0;
const log = window.__log = [];
function bowl(times) { for (let i = 0; i < times; i++) room.bowl(330 - 66 * i, 0.3, 1.6 * i); log.push('bowl' + times); }
// The breathing sound: a high bell for in and a low one for out, or the sea waves of version 1. turn() is told of each change of breath, level() of every heartbeat.
function startGuide() {
  const kind = Calm.get('guide'); mark.guide = kind; if (kind === 'off') return;
  if (kind === 'sea') { const w = Session.Sea(ac, room.bed, SEA); sea = { turn() {}, level: w.set, stop: w.stop }; }
  else { const w = Calm.Bells(ac, room.bed, BELLS); sea = { turn: w.turn, level() {}, stop: w.stop }; }
}
// the 7 Hz background runs from the first guided breath through the quiet part, to the end
function startTheta() { if (mark.theta) theta = Calm.Theta(ac, room.out, 0.08); }
function stopTheta(ease) { if (theta) theta.stop(ease); theta = null; }
function stopGuide() { if (sea) sea.stop(); sea = null; }
function say(line, vol) { log.push(line); room.say(line, vol); }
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
    if (mark.heart) { // only for those who asked to hear it
      Session.beat(ac, room.bed, ac.currentTime + w, T, 0.4);
      sounded.push([Math.round(performance.now() + w * 1000), Math.round(T * 1000), real ? 1 : 0]);
    }
    if (pace) pace.beat((rows[rows.length - 1][0] - rows[mark.a0][0]) / 1000 + wait, T);
  });
  for (const r of rows.slice(mark.a0)) follow.push(r);
  live = true;
}
// seconds since the first reading, on the clock that the heartbeats are told in
const clock = () => (performance.now() - rows[mark.a0][0]) / 1000;
// where in the breathing a moment falls, from the waves that have been played so far
const breathing = () => Session.phase(pace.starts, pace.cycle);
// From the first breath on, the breathing is counted in heartbeats, which no longer have to be heard. It starts at about eight
// seconds a breath and grows to ten over two minutes, so nobody has to slow down at once. If the heartbeat is lost, the last pace is kept.
function startBreath() {
  const from = clock(), until = from + G1 - G0;
  script = Calm.Script(minutes > 5 ? 2 : 1, guideNow);
  pace = Session.Pacer(from, follow.period || 1, (turn, at, level, ease, i, len) => {
    const wait = Math.max(0.005, at - clock() - Math.min(0.35, ac.outputLatency || ac.baseLatency || 0)), t = ac.currentTime + wait;
    if (follow) follow.cycle = pace ? pace.cycle : 8;
    if (sea) { sea.level(level, t, ease); if (turn) sea.turn(turn, t, len); }
    if (turn) setTimeout(() => {
      if (!pace) return;
      $('title').textContent = turn === 'in' ? 'Breathe in' : 'Breathe out'; $('text').textContent = '';
      const line = at < until - 9 && script(turn, i, at > from + 0.6 * (until - from)); if (line) say(line);
    }, wait * 1000);
  }, t => 8 + 2 * Math.min(1, (t - from) / 120));
  mark.starts = pace.starts; mark.turns = pace.turns; mark.counts = pace.counts;
}
// Looks at the last forty seconds and picks the one line that would help most, or nothing. Nothing it says is a correction:
// feeling watched or marked is the opposite of rest. urgent: only when the heartbeat is lost.
function guideNow(i, urgent) {
  const said = c => cues.filter(x => x.cue === c).length, lastCue = cues.length ? cues[cues.length - 1].breath : -99;
  const lost = !follow || !follow.locked;
  if (urgent) { if (!lost || said('move') > 1 || i - lastCue < 8) return null; cues.push({ breath: i, cue: 'move' }); return 'move'; }
  const now = rows[rows.length - 1][0], recent = rows.slice(-2700).filter(r => r[0] > now - 40000);
  if (recent.length < 1500 || lost) return null;
  const L = Session.live(recent.slice(-1300), mark.k), B = Session.breath(recent), t = (now - rows[mark.a0][0]) / 1000;
  const H = Session.swing(Session.recent(rows, mark.a0, follow.beats, t - 40, mark.k), breathing());
  let cue = null;
  if (L.moved > 0) cue = said('heavy') < 3 ? 'heavy' : null; // the body moved
  else if (B.depth > 0.15 && B.r > 0.6 && Math.abs(B.period / pace.cycle - 1) > 0.2) cue = said('again') < 3 ? 'again' : null; // breathing at another pace than the sound
  else if (H && H.score > Math.max(45, (mark.best || 0) + 8)) { cue = said('follows') < 3 ? 'follows' : null; mark.best = H.score; } // resonance is rising
  else if (H && H.swing < 3 && said('deeper') < 2) cue = 'deeper'; // the pulse hardly moves with the breath
  if (cue && cues.length && cues[cues.length - 1].cue === cue && i - lastCue < 12) cue = null;
  mark.looks = (mark.looks || []).concat([[i, H && Math.round(H.score), H && +H.swing.toFixed(1), L.moved, +B.depth.toFixed(2), +B.period.toFixed(1), +B.r.toFixed(2), cue]]);
  if (cue) cues.push({ breath: i, cue });
  return cue;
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
    const report = result(), again = !report; // without a report, the start controls come back at once
    $('len').hidden = $('sound').hidden = !again;
    const bpm = (facts.minutes || []).filter(Boolean).map(m => m.bpm).sort((p, q) => p - q);
    SessionHistory.add('chest', { at: begun, min: mark.minutes, score: facts.resonance == null ? null : facts.resonance, bpm: bpm.length ? Math.round(bpm[bpm.length >> 1]) : null, hrv: facts.hrvRest || null, asked: answers.hypnagogic, note: answers.note, itself: answers.itself, when: answers.when, r: report });
    if (!report) return show('Too few readings', 'Keep the screen on and this page open during the session.');
    // a quiet closing screen: the numbers come only after a tap
    document.body.classList.add('done'); tint(100); $('go').textContent = 'New session';
    show('Your session is complete', 'Rest as long as you like. Your report is ready when you are.');
    Report.ready($('report'), begun);
  }, 300);
}
function show(title, text, info) { $('title').textContent = title; $('text').textContent = text || ''; $('info').textContent = info || ''; }
function finish(quiet) {
  clearInterval(timer); running = false; on = false; follow = null; pace = null; window.removeEventListener('devicemotion', onMotion);
  if (lock) { lock.release().catch(() => {}); lock = null; }
  document.body.classList.remove('run');
  if (quiet) { tint(100); stopGuide(); room.close(); }
  stopTheta(quiet ? 0.3 : 1.5);
  $('big').hidden = true; $('len').hidden = $('sound').hidden = !quiet; $('go').textContent = 'Try again';
}
async function start() {
  ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); if (room) room.close(); room = Calm.Room(ac);
  if (Calm.get('voice') !== 'off') Calm.load(ac, Calm.get('voice'));
  if (!window.DeviceMotionEvent) return show('This device has no motion sensor', 'Open this page on a phone.');
  if (DeviceMotionEvent.requestPermission) {
    let ok = 'denied'; try { ok = await DeviceMotionEvent.requestPermission(); } catch (e) {}
    if (ok !== 'granted') return show('Motion access is off', 'Allow motion sensors for this site in your browser, then reload the page.');
  }
  try { lock = await navigator.wakeLock.request('screen'); } catch (e) {}
  running = true; gotEvent = false; rows = []; mark = { minutes, version: 2, voice: Calm.get('voice'), heart: Calm.get('heart') === 'on', theta: Calm.get('theta') === 'on' }; sounded = []; cues = []; facts = {}; answers = {}; $('len').hidden = $('sound').hidden = $('save').hidden = $('intro').hidden = $('ask').hidden = $('more').hidden = true; begun = Date.now(); document.body.classList.remove('done'); document.body.classList.add('run'); tint(null); scrollTo(0, 0); $('report').hidden = true; $('big').hidden = false; $('go').textContent = 'Stop';
  window.addEventListener('devicemotion', onMotion);
  show('Lie down, phone on your chest', 'There is nothing to get right.'); say('lie');
  const steps = [
    [3, () => { if (!gotEvent) { finish(true); show('No motion readings', 'This browser is not sharing the motion sensor. Try Chrome or Safari on a phone.'); } }],
    [7, () => say('arrive')],
    [SETTLE, () => { bowl(1); show('Breathe normally', 'Stay still.'); }],
    [SETTLE + 1.5, () => say('normal')],
    [A0, () => { on = true; mark.a0 = rows.length; }],
    [A1, () => { mark.a1 = rows.length; const sea = Calm.get('guide') === 'sea'; show('Breathe with the sound', sea ? 'In as it rises. Out as it falls. Softly, into the belly.' : 'High bell: breathe in. Low bell: breathe out. Softly, into the belly.'); say(sea ? 'tones' : 'bells'); }]
  ];
  steps.push([G0, () => { mark.g0 = rows.length; startGuide(); startTheta(); startHeart(); startBreath(); }]);
  steps.push([G1, () => { mark.g1 = rows.length; follow = null; pace = null; stopGuide(); show('Let your breath be', 'Stay still for a moment.'); say('quiet'); }]);
  steps.push([B0, () => { mark.b0 = rows.length; }]);
  steps.push([B1, () => { finish(false); bowl(2); setTimeout(() => { if (!running) say('end'); }, 3200); ask(); }]);
  const t0 = performance.now(); let next = 0, look = 0;
  timer = setInterval(() => {
    const s = (performance.now() - t0) / 1000, left = Math.max(0, Math.ceil(B1 - s));
    $('big').textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
    while (running && next < steps.length && s >= steps[next][0]) steps[next++][1]();
    if (running && pace) pace.tick(clock());
    if (running && follow && s >= look) { look = s + 2; paint(); }
  }, 50);
}
// Works out the session and gives the details that the report is drawn from (see report.js), or null when there is nothing to report.
function result() {
  const guided = rows.slice(mark.g0, mark.g1), r = Math.round, mid = a => a.slice().sort((p, q) => p - q)[a.length >> 1];
  $('save').hidden = rows.length < 600; scrollTo(0, 0);
  if (guided.length < 1200) return null;
  const off = (rows[mark.g0][0] - rows[mark.a0][0]) / 1000, S = (mark.starts || []).map(t => t - off), U = (mark.turns || []).map(t => t - off), where = Session.phase(S, 10);
  const M = window.__minutes = Session.minutes(guided, mark.ks, mark.k, where), ok = M.map((m, i) => m && { i, ...m }).filter(Boolean);
  facts = { minutes: M, beats: M.beats.map(b => [+b.t.toFixed(3), b.real ? 1 : 0]) };
  const B = Session.match(guided, where), seen = B.filter(v => v != null), felt = M.beats.filter(b => b.real).length;
  facts.breath = seen.length ? r(seen.reduce((s, v) => s + v, 0) / seen.length) : null;
  const report = { clear: M.beats.length ? r(100 * felt / M.beats.length) : 0, breath: facts.breath, pace: S.length > 1 ? r(60 * (S.length - 1) / (S[S.length - 1] - S[0])) : null, wave: null, top: null,
    min: M.map((m, i) => [B[i] == null ? null : B[i], m && r(m.score), m && r(m.bpm)]) };
  // at rest, before the waves: slow breathing raises the number by itself. The two minutes only help to time the beats.
  let hrv = null; try { hrv = Session.hrv(rows.slice(mark.a0).filter(x => x[0] < rows[mark.a0][0] + 120000), mark.ks, 0, (rows[mark.a1][0] - rows[mark.a0][0]) / 1000); } catch (e) {}
  facts.hrvRest = hrv && r(hrv);
  try {
    const R = Wave.compare(rows.slice(mark.a0, mark.a1), rows.slice(mark.b0));
    if (R.felt) { report.wave = r(R.b.smooth); facts.wave = { score: [R.a.smooth, R.b.smooth], perSecond: [R.a.hz, R.b.hz], size: [R.a.size, R.b.size], clear: [R.a.clear, R.b.clear], sensor: R.name }; }
  } catch (e) {}
  if (ok.length < Math.min(3, M.length)) return report; // the heartbeat was not clear enough for a score, but the breath may have been
  // the score of the session is its middle minute, so one very good or very poor minute does not decide it
  facts.resonance = r(mid(ok.map(m => m.score)));
  const top = ok.reduce((p, q) => q.score > p.score ? q : p).i;
  return Object.assign(report, { top, swing: r(mid(ok.map(m => m.swing))), steady: r(100 * mid(ok.map(m => m.steady))), line: pulse(M.beats, top), guide: guide(S, U, top) });
}
// one minute of the pulse, as [second, bpm]
function pulse(beats, minute) {
  const t0 = minute * 60, pts = [];
  for (let i = 1; i < beats.length; i++) if (beats[i].real && beats[i - 1].real) { const t = (beats[i].t + beats[i - 1].t) / 2; if (t >= t0 && t <= t0 + 60) pts.push([+(t - t0).toFixed(1), +(60 / (beats[i].t - beats[i - 1].t)).toFixed(1)]); }
  const typical = pts.map(p => p[1]).sort((p, q) => p - q)[pts.length >> 1];
  return pts.filter(p => Math.abs(p[1] / typical - 1) < 0.25);
}
// the breaths as they were sounded in that minute: when each began, when it turned, and when it ended
function guide(S, U, minute) {
  const t0 = minute * 60;
  return S.map((a, i) => { const b = U[i] > a ? U[i] : a + 4; return [a, b, S[i + 1] > b ? S[i + 1] : b + 6]; }).filter(g => g[2] > t0 && g[0] < t0 + 60).map(g => g.map(t => +(t - t0).toFixed(1)));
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
  const text = JSON.stringify({ version: 9, saved: new Date().toISOString(), columns: 'ms,ax,ay,az,gx,gy,gz', mark, cues, facts, answers, sounded: sounded.map(x => [Math.round(x[0] - t0), x[1], x[2]]), rows: rows.map(r => r.map((v, i) => i ? +v.toFixed(3) : +(v - t0).toFixed(1))) });
  const a = document.createElement('a'); a.href = URL.createObjectURL(await zip('session.json', text)); a.download = 'body-wave-' + new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-') + '.zip';
  document.body.append(a); a.click(); a.remove(); b.disabled = false; b.textContent = 'Saved to downloads'; setTimeout(() => { b.textContent = 'Save data'; }, 4000);
};
for (const b of document.querySelectorAll('#len button')) b.onclick = () => { setLength(+b.dataset.min); try { localStorage.setItem('chest-minutes', minutes); } catch (e) {} };
for (const b of document.querySelectorAll('#more .pick button')) b.onclick = () => {
  const pick = b.parentNode, was = b.getAttribute('aria-checked') === 'true'; // a second tap takes the choice back
  for (const o of pick.children) o.setAttribute('aria-checked', o === b && !was);
  if (was) delete answers[pick.dataset.key]; else answers[pick.dataset.key] = b.textContent;
};
// from the closing screen back to the first one, with the last report and its data still at hand
function home() {
  document.body.classList.remove('done'); $('report').hidden = true; $('len').hidden = $('sound').hidden = false; $('go').textContent = 'Start';
  show('One even wave', 'Lie on your back, phone flat on your chest.', 'Do not use with a pacemaker or other implanted heart device. For relaxation, not medical use. If you feel dizzy, breathe normally.'); scrollTo(0, 0);
}
$('see').onclick = () => { const note = $('note').value.trim(); if (note) answers.note = note; reading(); };
$('yes').onclick = () => answer(true); $('no').onclick = () => answer(false);
$('go').onclick = () => { if (running) { finish(true); show('Stopped', 'Tap Try again when you are ready.'); } else if (document.body.classList.contains('done')) home(); else start(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && running) { finish(true); show('Stopped', 'The page has to stay open during the test.'); } });
Calm.settings($('sound'), { voice: ['deep', 'warm'], guide: ['bells', 'sea'], heart: ['off', 'on'], theta: ['off', 'on'] });
