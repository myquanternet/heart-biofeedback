/* The research version of the chest app. Four kinds of session that differ only in what times the breath. Length, voice, body
   scan, background sound and screen are the same in all four, and every measurement is made on the breath that was really taken.
   The sound test is a second study beside it, with its own plan and results: nothing guides the breath, and only the sound differs. */
const $ = id => document.getElementById(id);
const FIXED = 6, PACES = [6.5, 6, 5.5, 5, 4.5], TRY = 120;     // breaths a minute; seconds for each pace that is tried
const SETTLE = 14, A0 = SETTLE + 7.5, END = 900, AFTER = 180;
const READER = 2;                                            // how beats are found after a session. Version 1 missed many clear ones, so a pace found with it is not used
const SOUND = 1200, SLIDE = 780;                             // the sound test: 20 minutes of sound, of which the first 13 slide
const isSound = kind => kind in SoundStudy.KINDS, book = () => mark.test === 'sound' ? SoundStudy : Study;
// when each part starts, in seconds: before (own breath), the middle part, after (own breath again)
function times(kind) {
  if (isSound(kind)) { const A1 = A0 + 120, G0 = A1 + 8, G1 = G0 + SOUND; return { A1, G0, G1, B0: G1 + 8, B1: 1500 }; }
  if (kind === 'pace') { const A1 = A0 + 60, G0 = A1 + 14.5, G1 = G0 + TRY * PACES.length; return { A1, G0, G1, B0: G1 + 8, B1: G1 + 20 }; }
  return { A1: A0 + 120, G0: A0 + 134.5, G1: END - AFTER - 8, B0: END - AFTER, B1: END };
}
let ac, room, lock, timer, rows = [], on = false, mark = {}, running = false, gotEvent = false, sea = null, tone = null, follow = null, pace = null, session = null, talk = null;
const log = window.__log = [];
const clock = () => (performance.now() - rows[mark.a0][0]) / 1000; // seconds since the first row that counts
function show(title, text) { $('title').textContent = title; $('text').textContent = text || ''; }
function say(line) { log.push(line); room.say(line); }
function bowl(n) { for (let i = 0; i < n; i++) room.bowl(330 - 66 * i, 0.3, 1.6 * i); }

function onMotion(e) {
  const a = e.accelerationIncludingGravity, r = e.rotationRate || {}; if (!a || a.x == null) return;
  gotEvent = true; if (!on) return;
  const row = [e.timeStamp, a.x, a.y, a.z, r.alpha || 0, r.beta || 0, r.gamma || 0]; rows.push(row); if (follow) follow.push(row);
}

/* The breathing timed by a clock. goal(t) is how many seconds the breath that starts at t takes: two fifths in, three fifths out.
   It has the same shape as Session.Pacer, which counts the breaths in heartbeats. */
function Clock(start, on, goal) {
  const starts = [], turns = []; let at = start, len = goal(start), out = false;
  return {
    beat() {}, starts, turns, get cycle() { return len; },
    tick(now) {
      while (now > at - 0.3) {
        if (!out) { len = goal(at); starts.push(at); on('in', at, starts.length - 1, 0.4 * len); at += 0.4 * len; }
        else { turns.push(at); on('out', at, starts.length - 1, 0.6 * len); at += 0.6 * len; }
        out = !out;
      }
    }
  };
}
/* What the voice says in the middle part: the same lines at the same times in every kind. With a guide, a line waits for the next
   out-breath, and the first four breaths are named. Nothing it says depends on how the session is going. */
function Talk() {
  const lines = [[45, 'face'], [65, 'jaw'], [85, 'shoulders'], [105, 'arms'], [125, 'belly'], [145, 'legs'], [165, 'whole'], [205, 'ease'], [265, 'nowhere'], [345, 'nothing']]; let n = 0;
  const due = s => n < lines.length && s >= lines[n][0] ? lines[n++][1] : null;
  return {
    turn(turn, i, s) { const line = i < 3 ? turn : i === 3 ? turn + '2' : turn === 'out' ? due(s) : null; if (line) say(line); },
    tick(s) { if (!pace) { const line = due(s); if (line) say(line); } }
  };
}
function startMiddle() {
  const first = rows.slice(mark.a0, mark.a1), gyro = first.some(r => r[4] || r[5] || r[6]), clear = k => { try { return Wave.part(first, k).clear || 0; } catch (e) { return 0; } };
  mark.k = gyro && clear(4) >= clear(1) ? 4 : 1; mark.ks = gyro ? [4, 1] : [1]; mark.g0 = rows.length;
  if (mark.test === 'sound') { // no surf here: in the studies that hid a beat in noise, the brain did not follow it
    mark.from = clock(); mark.sound = { pitch: Slide.PITCH, from: Slide.FROM, to: Slide.TO, slide: SLIDE, total: SOUND }; talk = Talk(); tone = Slide.start(ac, room.out, mark.kind, ac.currentTime + 0.1, SLIDE, SOUND);
    return show('Rest and listen', 'There is nothing to do.');
  }
  // a quiet even surf in every kind of session; low notes would shake the phone, so they are left out
  const cut = ac.createBiquadFilter(); cut.type = 'highpass'; cut.frequency.value = 190; cut.connect(room.bed); sea = Session.Sea(ac, cut, 0.12); sea.set(0.35, ac.currentTime, 1);
  const from = clock(), until = from + session.G1 - session.G0; talk = Talk(); mark.from = from;
  if (mark.kind === 'natural') return show('Breathe as you like', 'Rest, and let the breath do what it does.');
  tone = Calm.Bells(ac, room.bed, 0.2); mark.guide = 'bells';
  const late = () => Math.min(0.35, ac.outputLatency || ac.baseLatency || 0);
  const turn = (turn, at, i, len) => {
    if (at > until - 1) return;
    const wait = Math.max(0.005, at - clock() - late()); tone.turn(turn, ac.currentTime + wait, len);
    setTimeout(() => { if (running && pace) { show(turn === 'in' ? 'Breathe in' : 'Breathe out'); talk.turn(turn, i, at - from); } }, wait * 1000);
  };
  // with a guide, breaths begin at about eight seconds and reach their pace in two minutes, so that nobody has to slow down at once
  const ease = (goal, t) => { const a = Math.min(8, goal); return a + (goal - a) * Math.min(1, (t - from) / 120); };
  if (mark.kind === 'heart') {
    follow = Session.Follower(mark.ks, (wait, T) => { if (!pace) return; mark.beats = (mark.beats || 0) + 1; pace.beat((rows[rows.length - 1][0] - rows[mark.a0][0]) / 1000 + wait, T); });
    for (const r of rows.slice(-2700)) follow.push(r); // the last 45 seconds are enough to find the rhythm
    pace = Session.Pacer(from, follow.period || 1, (t, at, level, e, i, len) => { if (follow) follow.cycle = pace ? pace.cycle : 8; if (t) turn(t, at, i, len); }, t => ease(60 / FIXED, t));
    mark.counts = pace.counts;
  } else {
    const goal = mark.kind === 'pace' ? t => 60 / PACES[Math.min(PACES.length - 1, Math.floor((t - from + 0.5) / TRY))] : t => ease(60 / mark.bpm, t);
    pace = Clock(from + 0.3, turn, goal);
  }
  mark.starts = pace.starts; mark.turns = pace.turns;
}
function stopMiddle() { mark.g1 = rows.length; pace = null; follow = null; talk = null; if (tone) tone.stop(); if (sea) sea.stop(); tone = sea = null; }

function finish(quiet) {
  clearInterval(timer); running = false; on = false; window.removeEventListener('devicemotion', onMotion);
  if (lock) { lock.release().catch(() => {}); lock = null; }
  if (quiet) { stopMiddle(); room.close(); }
  document.body.classList.remove('run'); $('big').hidden = true;
}
function stop(title, text) {
  const done = { at: mark.begun, kind: mark.kind, study: mark.study, seconds: Math.round((Date.now() - mark.begun) / 1000) };
  finish(true); if (done.study) text = 'This session does not count. The next one will be of the same kind.'; if (gotEvent) book().stopped(done); home(); show(title, text);
}
async function start(kind, study) {
  ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); if (room) room.close(); room = Calm.Room(ac);
  if (Calm.get('voice') !== 'off') Calm.load(ac, Calm.get('voice'));
  if (!window.DeviceMotionEvent) return show('This device has no motion sensor', 'Open this page on a phone.');
  if (DeviceMotionEvent.requestPermission) {
    let ok = 'denied'; try { ok = await DeviceMotionEvent.requestPermission(); } catch (e) {}
    if (ok !== 'granted') return show('Motion access is off', 'Allow motion sensors for this site in your browser, then reload the page.');
  }
  try { lock = await navigator.wakeLock.request('screen'); } catch (e) {}
  const own = Study.state.pace; session = times(kind); running = true; gotEvent = false; rows = [];
  mark = { research: 1, test: isSound(kind) ? 'sound' : 'breath', kind, study, begun: Date.now(), voice: Calm.get('voice'), bpm: kind === 'personal' ? (own ? own.bpm : FIXED) : kind === 'fixed' || kind === 'heart' ? FIXED : null };
  document.body.classList.add('run'); $('results').hidden = $('save').hidden = $('ask').hidden = $('ears').hidden = $('home').hidden = true; $('big').hidden = false; $('go').hidden = false; $('go').textContent = 'Stop'; scrollTo(0, 0);
  window.addEventListener('devicemotion', onMotion);
  show('Lie down, phone on your chest', 'There is nothing to get right.'); say('lie');
  const steps = [
    [3, () => { if (!gotEvent) stop('No motion readings', 'This browser is not sharing the motion sensor. Try Chrome or Safari on a phone.'); }],
    [7, () => say('arrive')],
    [SETTLE, () => { bowl(1); show('Breathe normally', 'Stay still.'); }],
    [SETTLE + 1.5, () => say('normal')],
    [A0, () => { on = true; mark.a0 = rows.length; }],
    [session.A1, () => { mark.a1 = rows.length; if (isSound(kind)) show('Breathe as you like', 'A soft sound comes next.'); else if (kind === 'natural') { show('Breathe as you like', 'There is nothing to follow.'); say('normal'); } else { show('Breathe with the bells', 'High bell, breathe in. Low bell, breathe out. Softly, into the belly.'); say('bells'); } }],
    [session.G0, () => { if (rows.length < 1500) return stop('Too few readings', 'Keep the screen on and this page open during the session.'); startMiddle(); }],
    [session.G1, () => { stopMiddle(); show('Let your breath be', 'Stay still.'); say('quiet'); }],
    [session.B0, () => { mark.b0 = rows.length; }],
    [session.B1, () => { mark.end = rows.length; finish(false); bowl(2); setTimeout(() => { if (!running) say('end'); }, 3200); kind === 'pace' ? found() : ask(); }]
  ];
  const t0 = performance.now(); let next = 0;
  timer = setInterval(() => {
    const s = (performance.now() - t0) / 1000, left = Math.max(0, Math.ceil(session.B1 - s));
    $('big').textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
    while (running && next < steps.length && s >= steps[next][0]) steps[next++][1]();
    if (running && pace) pace.tick(clock()); if (running && talk) talk.tick(clock() - mark.from);
  }, 50);
}

// the pace: the one at which the pulse swung most, and most steadily, with the measured breath, in the last 90 of its 120 seconds
function found() {
  $('go').hidden = true; show('Reading your session');
  setTimeout(() => {
    let list = [];
    try {
      const part = rows.slice(mark.a0), beats = Measure.beats(part, mark.ks);
      const B = Measure.breath(part), g = mark.from; list = PACES.map((bpm, i) => { const a = g + i * TRY + 30, own = beats.filter(b => b.t >= a && b.t < a + TRY - 30), felt = own.length ? own.filter(b => b.real).length / own.length : 0, r = felt < 0.7 ? null : Measure.rsa(beats, B, a, a + TRY - 30), took = B.starts.map((t, j) => B.good[j] && t >= a && B.starts[j + 1] <= a + TRY - 30 ? B.starts[j + 1] - t : 0).filter(Boolean); return { bpm, followed: took.length > 3 && Math.abs(60 / Measure.mean(took) / bpm - 1) < 0.12, felt: Math.round(100 * felt), swing: r && +r.swing.toFixed(1), score: r && Math.round(r.score) }; });
    } catch (e) {}
    const ok = list.filter(p => p.followed && p.score != null), best = ok.length >= 3 ? ok.reduce((p, q) => q.score > p.score || q.score === p.score && q.swing > p.swing ? q : p) : null;
    $('save').hidden = rows.length < 600; mark.paces = list; home();
    if (!best || !best.score) return show('No clear pace yet', 'The phone could not read enough of it. Try again with the phone just left of the breastbone, on thin clothing.');
    const close = ok.filter(p => p !== best && p.score > 0.7 * best.score).map(p => p.bpm); // one short try of each pace can't tell such small differences apart
    Study.pace({ bpm: best.bpm, at: mark.begun, reader: READER, list }); home(); show('Your pace is ' + best.bpm + ' breaths a minute', (close.length ? close.join(' and ') + (close.length > 1 ? ' were' : ' was') + ' nearly as good, so take it as a rough figure. ' : '') + 'The study can begin. Leave it for another day if you like.');
  }, 300);
}
// the one question, before any number is worked out or shown
function ask() { show('Were you in a hypnagogic state at any point during this session?', 'The drifting state between waking and sleep, often with images, sounds or odd sensations.'); $('ask').hidden = false; $('go').hidden = true; }
function answer(yes) {
  $('ask').hidden = true; show('Reading your session'); mark.hypnagogic = yes;
  setTimeout(() => {
    let m = null; try { m = Measure.analyse(rows, mark); } catch (e) { log.push('analysis: ' + e.message); }
    const slim = m && { before: m.before, during: m.during, after: m.after, vibration: { follow: m.vibration.follow, unsure: m.vibration.unsure } }, B = book(), x = { at: mark.begun, kind: mark.kind, bpm: mark.bpm, study: mark.study, yes, voice: mark.voice, guide: mark.guide, reader: READER, beatsCounted: mark.beats || null, m: slim };
    mark.measures = m; B.add(x); $('save').hidden = rows.length < 600; home();
    const sound = B === SoundStudy, n = B.counted().length, a = slim && slim.after, clear = a ? 'The phone read ' + a.beatsClear + '% of your heartbeats and ' + a.breathClear + '% of your breathing in the quiet end.' : 'The phone could not read this session well.';
    if (!mark.study) { show('What was measured', Study.KINDS[mark.kind][0] + ' session'); $('results').innerHTML = one(slim); $('results').hidden = false; }
    else if (n >= B.total) { show(sound ? 'The sound test is complete' : 'The study is complete', 'Your sessions are side by side under ' + (sound ? 'Sound test.' : 'Results.')); $(sound ? 'sounds' : 'kept').open = true; }
    else show((sound ? 'Sound session ' : 'Session ') + n + ' of ' + B.total + ' is saved', clear);
    if (!B.kept) $('text').textContent = 'This browser did not store the result. Save the session data now.';
  }, 300);
}

const v = (x, unit) => x == null ? 'Not clear' : x + (unit || '');
function one(m) {
  if (!m) return '<p>The phone could not read this session.</p>';
  const P = [m.before, m.during, m.after], line = (name, note, get) => '<tr><td>' + name + '<small>' + note + '</small></td>' + P.map(p => '<td>' + (p ? get(p) : 'Not clear') + '</td>').join('') + '</tr>';
  return '<table><thead><tr><th></th><th>Before</th><th>Middle</th><th>After</th></tr></thead><tbody>' +
    line('Breaths', 'a minute', p => v(p.breaths)) + line('Pulse', 'beats a minute', p => v(p.pulse)) +
    line('RSA score', 'pulse rising and falling with the breath, 0 to 100', p => v(p.rsa)) +
    line('In step (CRPS)', 'time in which beats kept their places in the breath, and what chance alone gives', p => p.crps == null ? 'Not clear' : Math.round(p.crps) + '%<small>chance ' + Math.round(p.crpsChance) + '%</small>') +
    line('More than chance?', 'beats 95% of 60 shifted copies', p => p.above == null ? 'Not clear' : p.above ? 'Yes' : 'No') +
    line('Energy near 7 Hz', 'of the chest vibration from 3 to 15 Hz. An even spread gives 8%', p => v(p.share7, '%')) +
    line('Heartbeats read', 'clearly', p => p.beatsClear + '%') + line('Breathing read', 'clearly', p => p.breathClear + '%') + '</tbody></table>' +
    '<p>Before and after, you breathed as you liked, so only there does CRPS show your body’s own synchronization. The middle leaves out its first minute.</p>' +
    '<p>Does the 7 Hz vibration move with the pulse? ' + (m.vibration.follow == null ? 'Your pulse changed too little to tell.' : m.vibration.follow > 0.6 ? 'Mostly yes, which points to a multiple of the heartbeat.' : m.vibration.follow < 0.4 ? 'Mostly no, which points to a rate that belongs to the chest or the phone.' : 'Partly, so this session does not decide it.') + '</p>';
}
function together() {
  const list = Study.counted(), mid = a => { a = a.filter(x => x != null); return a.length ? Math.round(Measure.median(a) * 10) / 10 : null; };
  return '<table><thead><tr><th>Kind</th><th>Yes</th><th>RSA<small>middle</small></th><th>CRPS<small>after</small></th><th>Chance<small>after</small></th></tr></thead><tbody>' + Object.keys(Study.KINDS).map(k => {
    const own = list.filter(x => x.kind === k), of = (part, key) => own.map(x => x.m && x.m[part] && x.m[part][key]);
    return '<tr><td>' + Study.KINDS[k][0] + '</td><td>' + (own.length ? own.filter(x => x.yes).length + ' of ' + own.length : '–') + '</td><td>' + (mid(of('during', 'rsa')) ?? '–') + '</td><td>' + (mid(of('after', 'crps')) ?? '–') + '</td><td>' + (mid(of('after', 'crpsChance')) ?? '–') + '</td></tr>';
  }).join('') + '</tbody></table><p>Middle values of each kind. CRPS is the percentage of time in step. With three sessions of a kind, differences here can easily be chance.</p>';
}
function heard() {
  const list = SoundStudy.counted().slice(0, SoundStudy.seen), mid = a => { a = a.filter(x => x != null); return a.length ? Math.round(Measure.median(a) * 10) / 10 : '–'; };
  return '<table><thead><tr><th>Sound</th><th>Yes</th><th>Breaths<small>a minute</small></th><th>Pulse<small>change</small></th></tr></thead><tbody>' + Object.keys(SoundStudy.KINDS).map(k => {
    const own = list.filter(x => x.kind === k), part = (x, p, key) => x.m && x.m[p] ? x.m[p][key] : null;
    return '<tr><td>' + SoundStudy.KINDS[k][0] + '</td><td>' + (own.length ? own.filter(x => x.yes).length + ' of ' + own.length : '–') + '</td><td>' + mid(own.map(x => part(x, 'during', 'breaths'))) + '</td><td>' + mid(own.map(x => { const a = part(x, 'before', 'pulse'), b = part(x, 'during', 'pulse'); return a == null || b == null ? null : b - a; })) + '</td></tr>';
  }).join('') + '</tbody></table><p>Breaths and pulse are middle values while the sound played. Pulse change is against the two minutes before it.</p><p>With three sessions of a sound, differences here can easily be chance. The plain beat can be heard as a pulse, so you may have known which it was, and expecting it to work can change the answer. Nothing here shows what your brain waves did.</p>';
}
function homeSound() {
  const n = SoundStudy.counted().length, all = n >= SoundStudy.total;
  $('soundGo').textContent = all ? 'Add nine more sessions' : 'Start sound session ' + (n + 1) + ' of ' + SoundStudy.total;
  $('soundBody').innerHTML = !n ? '' : (SoundStudy.open ? heard() : '') + (SoundStudy.seen === n ? '' : '<p>' + n + ' of ' + SoundStudy.total + ' sound sessions done. Which sound you had stays hidden until the last one. The file shows it.</p>');
  $('soundCsv').hidden = !SoundStudy.state.sessions.length; $('soundReveal').hidden = SoundStudy.seen === n; $('soundWipe').hidden = !SoundStudy.state.sessions.length;
}
// the first screen, which is also the one after a session
function home() {
  homeSound(); $('ears').hidden = true;
  const n = Study.counted().length, own = Study.state.pace, all = n >= Study.total, any = Study.state.sessions.length > 0;
  $('home').hidden = $('go').hidden = false; $('go').textContent = !own ? 'Find your pace' : all ? 'Try a heart-timed session' : 'Start session ' + (n + 1) + ' of ' + Study.total;
  show('One even wave', !own ? 'Lie on your back, phone flat on your chest. This first session takes ' + Math.round(times('pace').B1 / 60) + ' minutes.' : all ? 'The study is complete.' : 'Fifteen minutes on your back, phone flat on your chest. Follow what you hear.');
  $('kept').hidden = !any; $('reveal').hidden = Study.open || !n;
  $('keptBody').innerHTML = Study.open ? together() : '<p>' + n + ' of ' + Study.total + ' study sessions done. The numbers stay hidden until the last one. The file holds everything, also the kind of each session.</p>';
  $('wipe').textContent = 'Start the study again'; $('reveal').textContent = 'Show the numbers now';
}
function csv(B) {
  const parts = ['before', 'during', 'after'], keys = ['pulse', 'breaths', 'swing', 'steady', 'rsa', 'crps', 'crpsChance', 'hold', 'holdChance', 'rank', 'above', 'beatsPerBreath', 'share7', 'over7', 'peak', 'beatsClear', 'breathClear'], cell = x => x == null ? '' : x;
  const head = ['started', 'in_study', 'number', 'kind', 'pace_bpm', 'hypnagogic', 'numbers_seen', ...parts.flatMap(p => keys.map(k => p + '_' + k)), 'peak_follows_pulse', 'peak_follows_unsure']; let n = 0;
  const body = B.state.sessions.map(x => [new Date(x.at).toISOString(), x.study, x.study ? ++n : '', x.kind, cell(x.bpm), x.yes ? 'yes' : 'no', !!B.state.shown && x.at > B.state.shown, ...parts.flatMap(p => keys.map(k => cell(x.m && x.m[p] && x.m[p][k]))), cell(x.m && x.m.vibration.follow), cell(x.m && x.m.vibration.unsure)]);
  const stops = B.state.stopped.map(x => [new Date(x.at).toISOString(), x.study, '', x.kind + ' (stopped after ' + x.seconds + ' s)']);
  return [head, ...body, ...stops].map(r => r.join(',')).join('\r\n') + '\r\n';
}
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
// one small zip file, made on the phone (the same as in the chest app)
async function zip(name, text) {
  const raw = new TextEncoder().encode(text), nm = new TextEncoder().encode(name); let data = raw, how = 0, crc = -1;
  for (const b of raw) { crc ^= b; for (let k = 0; k < 8; k++) crc = crc >>> 1 ^ (crc & 1 ? 0xedb88320 : 0); } crc = ~crc >>> 0;
  try { data = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); how = 8; } catch (e) {}
  const head = (sig, mid, end) => { const v = new DataView(new ArrayBuffer(end)); v.setUint32(0, sig, true); let p = 4; if (mid) { v.setUint16(p, 20, true); p += 2; } v.setUint16(p, 20, true); v.setUint16(p + 4, how, true); v.setUint16(p + 8, 0x5c21, true); v.setUint32(p + 10, crc, true); v.setUint32(p + 14, data.length, true); v.setUint32(p + 18, raw.length, true); v.setUint16(p + 22, nm.length, true); return v; };
  const L = head(0x04034b50, false, 30), C = head(0x02014b50, true, 46), E = new DataView(new ArrayBuffer(22));
  E.setUint32(0, 0x06054b50, true); E.setUint16(8, 1, true); E.setUint16(10, 1, true); E.setUint32(12, 46 + nm.length, true); E.setUint32(16, 30 + nm.length + data.length, true);
  return new Blob([L, nm, data, C, nm, E], { type: 'application/zip' });
}
const stamp = t => new Date(t).toISOString().slice(0, 16).replace(/[T:]/g, '-');
$('save').onclick = async () => {
  const b = $('save'), t0 = rows[0][0]; b.disabled = true;
  download(await zip('session.json', JSON.stringify({ version: 10, saved: new Date().toISOString(), columns: 'ms,ax,ay,az,gx,gy,gz', mark, rows: rows.map(r => r.map((x, i) => i ? +x.toFixed(3) : +(x - t0).toFixed(1))) })), 'research-' + stamp(mark.begun) + '.zip');
  b.disabled = false; b.textContent = 'Saved to downloads'; setTimeout(() => { b.textContent = 'Save session data'; }, 4000);
};
const file = (B, name) => download(new Blob(['\ufeff' + csv(B)], { type: 'text/csv' }), name + stamp(Date.now()) + '.csv');
$('csv').onclick = () => file(Study, 'research-results-'); $('soundCsv').onclick = () => file(SoundStudy, 'sound-test-results-');
// what can't be taken back needs a second tap
const twice = (id, again, act) => { $(id).onclick = () => { const b = $(id); if (b.textContent !== again) { b.dataset.first = b.textContent; b.textContent = again; return; } b.textContent = b.dataset.first; act(); }; };
twice('reveal', 'Tap again to show', () => { Study.show(); home(); $('kept').open = true; });
twice('wipe', 'Tap again to delete all results', () => { Study.restart(); $('kept').open = false; $('results').hidden = true; home(); });
twice('soundReveal', 'Tap again to show', () => { SoundStudy.show(); home(); });
twice('soundWipe', 'Tap again to delete the sound results', () => { SoundStudy.restart(); home(); });
// before a sound session: are the headphones on, in stereo, and the right way round?
$('soundGo').onclick = () => {
  if (!SoundStudy.next) { SoundStudy.more(); return home(); }
  ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
  $('home').hidden = $('go').hidden = $('save').hidden = $('results').hidden = true; $('ears').hidden = false; scrollTo(0, 0);
  show('Put on your headphones', 'Tap each side. You should hear it in that ear only. Set the volume so that the tone is soft.');
};
$('left').onclick = () => Slide.ear(ac, 0); $('right').onclick = () => Slide.ear(ac, 1);
$('earsGo').onclick = () => start(SoundStudy.next, true); $('earsNo').onclick = () => { home(); show('Stereo headphones are needed', 'If both ears hear the same, look for “mono audio” in the accessibility settings of your phone and turn it off.'); };
$('yes').onclick = () => answer(true); $('no').onclick = () => answer(false);
$('go').onclick = () => {
  if (running) return stop('Stopped', 'Start again when you are ready.');
  const next = Study.next; if (!Study.state.pace) start('pace', false); else if (next) start(next, true); else start('heart', false);
};
for (const k in Study.KINDS) { const b = document.createElement('button'), s = document.createElement('small'); b.textContent = Study.KINDS[k][0]; s.textContent = Study.KINDS[k][1]; b.append(s); b.onclick = () => start(k, false); $('kinds').append(b); }
document.addEventListener('visibilitychange', () => { if (document.hidden && running) stop('Stopped', 'The page has to stay open during the session.'); });
Calm.settings($('sound'), { voice: ['deep', 'warm', 'off'] });
const redo = Study.state.pace && Study.state.pace.reader !== READER; if (redo) Study.pace(null);
home(); if (redo) show('One even wave', 'The app missed clear heartbeats when it worked out your pace. That is fixed, so please find your pace once more. It takes 12 minutes.');
