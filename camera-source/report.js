/* The report of one session, used by both apps. It is made on this device from the record that history.js keeps, and nothing is sent anywhere.
   Its link is #report-<start of the session>, on the page of the app that made it, so it opens on this device only.
   Report.ready(link, at) points a link at a session, when that session is over.
   The details of a session are in the field r of its record:
     both apps: clear (% of the time, or of the beats, that could be read), swing (bpm), top (strongest minute, from 0), min (one row a minute)
     chest:  min rows are [breath match %, resonance, bpm]; breath (%), pace (breaths a minute), steady (%), wave, line [[s, bpm]], guide [[in, out, end]]
     camera: min rows are [null, resonance, bpm]; pace (the ring), line [[s, bpm or null]] over the whole session */
(function () {
  'use strict';
  var OPEN_AT_ONCE = false;                                       // true: the report opens by itself at the end, without a tap on the link
  var app = document.querySelector('[data-past]').dataset.past, box = null, body = null, heart = null, shown = null, back = null;
  var CALM = '#b79bff', MUTED = '#a39cb1', TEXT = '#ece8f2', LINE = '#322d3d', TRACK = '#2a2535';

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function hue(v) { return Math.round(2.8 * v); }                 // the scale of both apps: red is low, violet is high
  function colour(v, light) { return 'hsl(' + hue(v) + ' 85% ' + (light || 58) + '%)'; }
  function day(at, o) { return new Date(at).toLocaleString('en-GB', o); }
  function text(x, y, s, size, fill, more) { return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + (fill || TEXT) + '" text-anchor="middle" ' + (more || '') + '>' + s + '</text>'; }
  function svg(w, h, label, inside) { return '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(label) + '">' + inside + '</svg>'; }
  function small(v) { return '<span class="rp-gem" style="--h:' + (v == null ? 0 : hue(v)) + ';--s:' + (v == null ? '0%' : '85%') + '"><img src="/heart.webp" alt=""></span>'; }
  function means(s) { return '<p class="rp-means"><b>What it means</b>' + s + '</p>'; }
  function card(title, s) { return '<section><h3>' + title + '</h3>' + s + '</section>'; }

  /* Three soft lines of light, one inside the other, like the wave under the heart in the chest app. */
  function glow(d, c, light) {
    return '<path d="' + d + '" stroke="' + c + '" stroke-width="13" opacity=".16"/><path d="' + d + '" stroke="' + c + '" stroke-width="6" opacity=".4"/><path d="' + d + '" stroke="' + light + '" stroke-width="1.6"/>';
  }
  function ribbons() {
    var s = '', i, x, d;
    for (i = 0; i < 7; i++) {
      d = '';
      for (x = -10; x <= 400; x += 10) d += (d ? 'L' : 'M') + x + ' ' + (92 + (i - 3) * (7 + 9 * Math.pow(Math.cos(x / 124), 2)) + 34 * Math.sin(x / 62 + i * 0.13)).toFixed(1);
      s += glow(d, 'hsl(' + Math.round(i * 280 / 6) + ' 85% 52%)', 'hsl(' + Math.round(i * 280 / 6) + ' 95% 80%)');
    }
    return '<svg class="rp-ribbons" viewBox="0 0 390 184" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round">' + s + '</g></svg>';
  }
  function ring(v) {
    var c = 2 * Math.PI * 42, dash = 'stroke-dasharray="' + (c * v / 100).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 55 55)" fill="none" stroke-linecap="round"';
    return svg(110, 110, v + '%', '<circle cx="55" cy="55" r="42" fill="none" stroke="' + TRACK + '" stroke-width="9"/><circle cx="55" cy="55" r="42" ' + dash + ' stroke="' + colour(v) + '" stroke-width="17" opacity=".18"/>' +
      '<circle cx="55" cy="55" r="42" ' + dash + ' stroke="' + colour(v) + '" stroke-width="9"/><circle cx="55" cy="55" r="42" ' + dash + ' stroke="' + colour(v, 80) + '" stroke-width="2"/>' + text(55, 63, v + '%', 24, TEXT, 'class="rp-num"'));
  }
  /* One bar a minute, 0 to 100. A minute that could not be read is an empty outline, never a zero. */
  function bars(list, name, unit) {
    var n = list.length, step = 330 / n, w = Math.min(40, step * 0.66), few = n <= 8, best = Math.max.apply(null, list.map(function (v) { return v == null ? -1 : v; })), s = '';
    list.forEach(function (v, i) {
      var x = step * (i + 0.5), h = v == null ? 26 : Math.max(4, v * 0.82), y = 104 - h, r = Math.min(w / 2, h / 2, 11);
      s += v == null ? '<rect x="' + (x - w / 2) + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="none" stroke="#5b4f78" stroke-dasharray="3 4"/>' + text(x, 96, '?', 14, MUTED)
        : '<rect x="' + (x - w / 2) + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + colour(v) + '"/><rect x="' + (x - w / 2) + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="url(#rp-shine)"/>';
      if (v != null && (few || v === best)) s += text(x, y - 6, v, 15, TEXT, 'class="rp-num"');
      if (few || i === 0 || (i + 1) % 5 === 0) s += text(x, 122, i + 1, 13, MUTED);
    });
    return svg(330, 126, name + ' by minute: ' + list.map(function (v, i) { return 'minute ' + (i + 1) + ' ' + (v == null ? 'not clear' : v + unit); }).join(', '),
      '<defs><linearGradient id="rp-shine" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".38"/><stop offset=".7" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><line x1="0" x2="330" y1="104.5" y2="104.5" stroke="' + LINE + '"/>' + s) +
      '<p class="rp-axis">Minutes of guided breathing' + (list.indexOf(null) >= 0 ? '. ? = not clear' : '') + '</p>';
  }
  /* The pulse as a line. With guide, the breathing sound is the soft shape behind it. */
  function curve(line, from, to, guide, label, left, right) {
    var v = line.filter(function (p) { return p[1] != null; }).map(function (p) { return p[1]; }), lo = Math.min.apply(null, v), hi = Math.max.apply(null, v), mid = (lo + hi) / 2, half = Math.max(3, (hi - lo) / 2), s = '', d = '', pen = false, last = null;
    function X(t) { return 34 + 296 * (t - from) / (to - from); }
    function Y(b) { return 62 - (b - mid) / half * 46; }
    if (guide && guide.length) {
      var g = 'M34 116', t, k, u;
      for (t = from; t <= to; t += 0.25) {
        k = 0; while (k < guide.length - 1 && guide[k + 1][0] <= t) k++;
        u = t < guide[k][0] ? 0 : t < guide[k][1] ? (t - guide[k][0]) / (guide[k][1] - guide[k][0]) : Math.max(0, 1 - (t - guide[k][1]) / (guide[k][2] - guide[k][1]));
        g += 'L' + X(t).toFixed(1) + ' ' + (112 - 96 * u * u * (3 - 2 * u)).toFixed(1);
      }
      s += '<path d="' + g + 'L330 116Z" fill="' + CALM + '" opacity=".2"/>';
    }
    line.forEach(function (p) {
      if (p[1] == null || last != null && p[0] - last > (to - from > 90 ? 12 : 2.4)) pen = false;
      if (p[1] == null) return;
      d += (pen ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); pen = true; last = p[0];
    });
    s += '<g fill="none" stroke-linejoin="round" stroke-linecap="round">' + glow(d, '#ff6b6b', '#ffd9d9') + '</g>';
    s += text(15, Y(hi) + 5, Math.round(hi), 14, TEXT, 'class="rp-num"') + text(15, Y(lo) + 5, Math.round(lo), 14, TEXT, 'class="rp-num"') + text(15, 67, 'bpm', 12, MUTED);
    return svg(330, 134, label, s + text(34, 131, left, 13, MUTED, 'style="text-anchor:start"') + text(330, 131, right, 13, MUTED, 'style="text-anchor:end"'));
  }

  var ICONS = {
    phone: 'M20 8h24a5 5 0 0 1 5 5v38a5 5 0 0 1-5 5H20a5 5 0 0 1-5-5V13a5 5 0 0 1 5-5ZM32 42c-7-5-10-8-10-13 0-6 8-7 10-1 2-6 10-5 10 1 0 5-3 8-10 13Z',
    top: 'M22 10 8 18l5 11 6-3v28h26V26l6 3 5-11-14-8c-3 7-17 7-20 0Z',
    still: 'M6 44h52M12 36c10-9 30-9 40 0M20 25c7-6 17-6 24 0M28 15c3-2 5-2 8 0',
    light: 'M32 20a12 12 0 1 1 0 24 12 12 0 0 1 0-24ZM32 6v6M32 52v6M6 32h6M52 32h6M14 14l4 4M46 46l4 4M50 14l-4 4M18 46l-4 4',
    face: 'M32 8c12 0 18 10 18 22S42 56 32 56 14 42 14 30 20 8 32 8ZM25 27v2M39 27v2M25 41c4 4 10 4 14 0'
  };
  function tips(list) {
    return '<div class="rp-tips">' + list.map(function (t, i) {
      var h = [280, 187, 47][i];
      return '<div><svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round">' + glow(ICONS[t[0]], 'hsl(' + h + ' 85% 58%)', 'hsl(' + h + ' 95% 84%)') + '</g></svg><b>' + t[1] + '</b><span>' + t[2] + '</span></div>';
    }).join('') + '</div>';
  }

  function headline(s) {
    var b = s.r.breath;
    if (s.score == null) return b >= 75 ? 'Good breathing, heart not readable' : 'Heart not readable this time';
    return s.score >= 70 ? 'Your heart moved with your breath' : s.score >= 40 ? 'Your heart followed your breath' : 'Your heart followed your breath a little';
  }
  function resonance(s) {
    var chest = app === 'chest', r = s.r, list = r.min.map(function (m) { return s.score == null ? null : m[1]; }), seen = list.filter(function (v) { return v != null; });
    var what = '<p>How strongly and steadily your pulse rises and falls with each slow breath, from 0 to 100.</p>';
    if (s.score == null) return card('Resonance: none this time', what + means((chest ? 'The phone could not time your heartbeats well enough.' : 'The camera could not follow your pulse for long enough.') + ' This says nothing about your heart.'));
    return card('Resonance', what + bars(list, 'Resonance', '') + means(
      (s.score >= 70 ? 'Your heart followed your breath strongly and steadily.' : s.score >= 40 ? 'Your heart clearly followed your breath, for part of the way.' : 'Your heart followed your breath only a little this time. That is common, and it differs a lot from one session to the next.') +
      (seen.length > 1 && r.top != null ? ' It was strongest in minute ' + (r.top + 1) + '.' : '') + ' It is a guide for practice, not a measure of health.'));
  }
  function breath(s) {
    var r = s.r; if (r.breath == null) return '';
    return card('Breath match', '<div class="rp-side">' + ring(r.breath) + '<p>How closely your chest moved with the breathing sound. 100% is perfectly together.</p></div>' + (r.min.length > 1 ? bars(r.min.map(function (m) { return m[0]; }), 'Breath match', '%') : '') +
      means(r.breath >= 75 ? 'You settled into the slow breathing' + (r.pace ? ', about ' + r.pace + ' breaths a minute' : '') + '.' : r.breath >= 50 ? 'You breathed with the sound for part of the time.' : 'Your breath mostly kept its own rhythm. Resting, drifting off and losing count all look the same here.'));
  }
  function swing(s) {
    var r = s.r, chest = app === 'chest', last;
    if (!r.line || r.line.filter(function (p) { return p[1] != null; }).length < 4) return '';
    if (chest) {
      if (s.score == null) return '';
      return card('Your pulse, breath by breath', '<p>Your strongest minute, minute ' + (r.top + 1) + '. The soft shape is the breathing sound, the bright line is your pulse.</p>' + curve(r.line, 0, 60, r.guide, 'Pulse during minute ' + (r.top + 1), '0 s', '60 s') +
        '<div class="rp-two"><div><b>' + r.swing + ' bpm</b><span>rise and fall with each breath</span></div><div><b>' + r.steady + '%</b><span>steadiness: how much of it kept to the breath</span></div></div>' +
        means('The pulse normally speeds up around the in-breath and slows down around the out-breath. Slow breathing makes this bigger.'));
    }
    last = r.line[r.line.length - 1][0];
    return card('Your pulse', '<p>Your heart rate through the session. Gaps are moments when the camera lost it.</p>' + curve(r.line, 0, Math.max(60, last), null, 'Heart rate through the session', 'Start', 'End') +
      '<div class="rp-two">' + (r.swing ? '<div><b>' + r.swing + ' bpm</b><span>rise and fall with each breath</span></div>' : '') + (s.bpm ? '<div><b>' + s.bpm + ' bpm</b><span>average pulse</span></div>' : '') + '</div>' +
      (r.swing ? means('With each slow breath your pulse rose and fell by about ' + r.swing + ' beats a minute. The camera does not see your breath itself, only the ring you were following.') : ''));
  }
  function more(s) {
    var r = s.r, chest = app === 'chest', ok = s.score == null ? [] : r.min.filter(function (m) { return m[2]; }), out = '';
    function row(name, value, note) { out += '<div><dt>' + name + '<small>' + note + '</small></dt><dd>' + value + '</dd></div>'; }
    if (chest && ok.length) row('Heart rate', ok[0][2] + ' → ' + ok[ok.length - 1][2] + ' bpm', 'First and last minute');
    if (chest) row('HRV at rest', s.hrv ? s.hrv + ' ms' : 'Not clear', s.hrv ? 'How much the time between beats changes, before the guided breathing. A rough number: compare weeks, not days' : 'Too few beats were timed well enough');
    row(chest ? 'Heartbeats felt clearly' : 'Pulse seen', r.clear + '%', chest ? 'How much of the heartbeat the phone could read' : 'How much of the session the camera could read');
    if (chest) row('Bentov’s body wave', r.wave == null ? 'Not clear' : r.wave + ' of 100', 'Experimental: probably too fine for this phone to feel');
    return card('Also measured', '<dl>' + out + '</dl>');
  }
  function compare(s) {
    var list = window.SessionHistory.list(app).filter(function (x) { return x.at <= s.at; }).slice(-5), prev = list[list.length - 2], d, say;
    if (list.length < 2) return card('Your sessions', '<p>This is the first one kept on this phone. From the next one on, you will see them side by side here.</p>');
    d = s.score != null && prev.score != null ? s.score - prev.score : null;
    say = d == null ? 'Sessions marked “not clear” have no score, so they cannot be compared.' : Math.abs(d) <= 5 ? 'About the same as last time.' : Math.abs(d) + ' points ' + (d > 0 ? 'higher' : 'lower') + ' than last time.';
    return card('Compared with your last sessions', '<div class="rp-past">' + list.map(function (x) {
      return '<div' + (x.at === s.at ? ' class="is-now"' : '') + '><i style="height:' + (x.score == null ? 0 : Math.max(4, x.score)) + 'px;--c:' + colour(x.score || 0) + '"></i>' + small(x.score) + '<b' + (x.score == null ? ' class="no"' : '') + '>' + (x.score == null ? 'not clear' : x.score) + '</b><span>' + day(x.at, { day: 'numeric', month: 'short' }) + '</span><span>' + day(x.at, { hour: '2-digit', minute: '2-digit' }) + '</span><span>' + Math.round(x.min) + ' min</span></div>';
    }).join('') + '</div><div class="rp-key">Low<i></i>High</div>' + means(say + ' Scores move a lot from one session to the next, so look for a direction over many sessions.'));
  }
  function noticed(s) {
    if (s.asked == null) return '';
    var said = [s.itself, s.when].filter(Boolean).map(esc).join(' · ');
    return card('What you noticed', '<p>Hypnagogic state, between waking and sleep: <b class="rp-yes">' + (s.asked ? 'yes' : 'no') + '</b></p>' + (said ? '<p>' + said + '</p>' : '') + (s.note ? '<blockquote>' + esc(s.note) + '</blockquote>' : '') + (s.asked ? '<p>Only you can tell. The phone cannot measure it.</p>' : ''));
  }
  function next(s) {
    if (app === 'chest') return s.score != null && s.r.clear >= 80 ? '' : card('For a clearer reading next time', tips([['phone', 'Phone', 'just left of the breastbone'], ['top', 'Thin top', 'no thick layers'], ['still', 'Lie still', 'until the end']]));
    return s.score != null && s.r.clear >= 70 ? '' : card('For a clearer reading next time', tips([['light', 'Soft light', 'on your face'], ['face', 'Fill the oval', 'with your face'], ['still', 'Hold still', 'phone on a stand']]));
  }

  function fill(s) {
    heart.style.setProperty('--h', s.score == null ? 0 : hue(s.score)); heart.style.setProperty('--s', s.score == null ? '0%' : '85%');
    box.querySelector('.rp-when').textContent = (app === 'chest' ? 'Chest session' : 'Camera session') + ' · ' + day(s.at, { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' + s.min + ' min';
    box.querySelector('h2').textContent = headline(s);
    box.querySelector('.rp-score').innerHTML = s.score == null ? '' : '<p><b>' + s.score + '</b> of 100 <span>resonance</span></p><div class="rp-scale"><i style="left:' + s.score + '%"></i></div><div class="rp-ends"><span>Low</span><span>High</span></div>';
    body.innerHTML = resonance(s) + breath(s) + swing(s) + more(s) + noticed(s) + compare(s) + next(s);
  }
  function build() {
    box = document.createElement('dialog'); box.className = 'rp'; box.setAttribute('aria-labelledby', 'rp-title');
    box.innerHTML = '<div class="rp-bar"><button type="button" class="rp-x" aria-label="Close the report">×</button></div><header><p class="rp-when"></p><h2 id="rp-title" tabindex="-1" autofocus></h2><div class="rp-art">' + ribbons() + '<div class="rp-heart"><img src="/heart.webp" alt=""></div></div><div class="rp-score"></div></header>' +
      '<main></main><footer><p>For relaxation, not medical use. The scores are experimental.</p><p>This report is kept only in this browser, on this phone. <a href="/about/#' + app + '">How it works</a></p><button type="button">Close</button></footer>';
    document.body.appendChild(box); body = box.querySelector('main'); heart = box.querySelector('.rp-heart');
    [].forEach.call(box.querySelectorAll('button'), function (b) { b.onclick = function () { box.close(); }; });
    box.addEventListener('close', function () { shown = null; if (/^#report-/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); if (back) back.focus(); back = null; });
    if (window.Heart3D) window.Heart3D(heart);                    // once: the same heart is used for every report
  }
  function route() {
    var m = /^#report-([0-9]+)$/.exec(location.hash), s = m && window.SessionHistory.find(app, +m[1]);
    if (!s || !s.r) { if (box && box.open) box.close(); return; }
    if (shown === s.at) return;
    if (!box) build();
    fill(s); shown = s.at;
    if (!box.open) { back = document.activeElement; box.showModal(); }
    box.scrollTop = 0;
  }

  var css = document.createElement('style');
  css.textContent = '.rp{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0 16px 40px;border:0;overflow:hidden auto;overscroll-behavior:contain;background:radial-gradient(120% 560px at 50% 200px,#1a1130 0,#07060a 100%) no-repeat #07060a;color:#ece8f2;font:400 17px/1.4 "Assistant",system-ui,-apple-system,"Segoe UI",Arial,sans-serif;text-align:left}' +
    '.rp *{box-sizing:border-box}.rp p{margin:0;max-width:none;font-size:16px}.rp header,.rp main,.rp footer{display:block;max-width:440px;margin:0 auto}' +
    '.rp-bar{position:sticky;top:0;z-index:2;height:0;max-width:440px;margin:0 auto;text-align:right}.rp .rp-x{width:44px;height:44px;margin:8px -6px 0 0;padding:0;font-size:26px;line-height:1;background:#17141dcc;color:#ece8f2}' +
    '.rp header{text-align:center;padding-top:22px}.rp .rp-when{color:#a39cb1;padding:0 44px}.rp h2{font:500 36px/1.1 "Frank Ruhl Libre",Georgia,serif;color:#ece8f2;margin:10px 0 0;text-wrap:balance;outline:0}' +
    '.rp-art{position:relative;height:270px;margin:0 -16px;display:grid;place-items:center;overflow:hidden}.rp-ribbons{position:absolute;left:0;top:62px;width:100%;height:184px;opacity:.8;-webkit-mask-image:linear-gradient(90deg,transparent,#000 12% 88%,transparent);mask-image:linear-gradient(90deg,transparent,#000 12% 88%,transparent)}' +
    '.rp-heart{position:relative;width:236px;height:236px;isolation:isolate;background:hsl(var(--h) var(--s) 50%);-webkit-mask-image:radial-gradient(closest-side,#000 88%,transparent 100%);mask-image:radial-gradient(closest-side,#000 88%,transparent 100%)}' +
    '.rp-heart img,.rp-gem img{display:block;width:100%;height:100%;object-fit:contain;mix-blend-mode:hard-light;filter:grayscale(1)}.rp-heart.is-3d{background:none;-webkit-mask-image:none;mask-image:none;touch-action:pan-y;cursor:grab}.rp-heart.is-3d img{display:none}.rp-heart canvas{display:block;width:100%;height:100%;margin:0}' +
    '.rp-score p{font-size:20px}.rp-score b,.rp-num,.rp-two b,.rp-past b{font-family:"Frank Ruhl Libre",Georgia,serif;font-weight:700;font-variant-numeric:tabular-nums}.rp-score b{font-size:64px;line-height:.9}.rp-score span{color:#a39cb1}' +
    '.rp-scale,.rp-key i{height:10px;border-radius:99px;background:linear-gradient(90deg,hsl(0 85% 50%),hsl(47 85% 50%),hsl(93 85% 50%),hsl(140 85% 50%),hsl(187 85% 50%),hsl(233 85% 50%),hsl(280 85% 50%))}.rp-scale{position:relative;margin:16px 9px 6px}.rp-scale i{position:absolute;top:50%;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:#ece8f2;box-shadow:0 0 0 3px #07060a}' +
    '.rp-ends{display:flex;justify-content:space-between;color:#a39cb1;font-size:14px;margin:0 9px}.rp main{display:flex;flex-direction:column;gap:12px;margin-top:20px;width:100%;min-height:0;overflow:visible}' +
    '.rp section{display:block;background:#15111dd9;border:1px solid #322d3d;border-radius:22px;padding:17px 16px;min-height:0}.rp h3{font:600 20px/1.2 "Assistant",system-ui,sans-serif;margin:0 0 6px;color:#ece8f2}.rp section>p{color:#a39cb1}.rp section>svg{display:block;width:100%;margin-top:10px}.rp svg text{font-family:"Assistant",system-ui,sans-serif}.rp svg text.rp-num{font-family:"Frank Ruhl Libre",Georgia,serif}' +
    '.rp .rp-axis{font-size:14px;text-align:center}.rp section>.rp-means{margin-top:12px;padding:11px 13px;border-radius:14px;background:#221a33;color:#ece8f2}.rp-means b{display:block;color:#b79bff;font-weight:600;font-size:15px}' +
    '.rp-side{display:flex;align-items:center;gap:12px;color:#a39cb1}.rp-side svg{flex:none;width:112px;margin:0 0 0 -8px}.rp-two{display:flex;gap:14px;margin-top:10px}.rp-two div{flex:1}.rp-two b{display:block;font-size:26px}.rp-two span{display:block;color:#a39cb1;font-size:15px;line-height:1.25}' +
    '.rp dl{margin:0}.rp dl div{display:flex;justify-content:space-between;gap:14px;padding:10px 0;border-top:1px solid #322d3d}.rp dl div:first-child{border:0;padding-top:4px}.rp dl div:last-child{padding-bottom:0}.rp dt{font-weight:600}.rp dt small{display:block;font-weight:400;font-size:14px;line-height:1.3;color:#a39cb1}.rp dd{margin:0;flex:none;font-weight:600;text-align:right}' +
    '.rp-yes{color:#ece8f2}.rp blockquote{margin:8px 0;padding:0 0 0 12px;border-left:3px solid #b79bff;color:#ece8f2;white-space:pre-line;overflow-wrap:anywhere}' +
    '.rp-past{display:flex;justify-content:center;align-items:flex-end;gap:4px;margin-top:14px;text-align:center}.rp-past div{flex:1 1 0;max-width:76px;display:flex;flex-direction:column;align-items:center}.rp-past i{width:34px;border-radius:11px;background:linear-gradient(#ffffff60,#fff0 70%),var(--c)}.rp-past b{font-size:21px;line-height:1.3}.rp-past b.no{font:400 14px/27px "Assistant",system-ui,sans-serif;color:#a39cb1;white-space:nowrap}.rp-past span:not(.rp-gem){font-size:13px;line-height:1.3;color:#a39cb1;white-space:nowrap}.rp-past .is-now span:not(.rp-gem){color:#b79bff}' +
    '.rp-gem{mix-blend-mode:screen;width:52px;height:52px;margin-top:4px;isolation:isolate;background:hsl(var(--h) var(--s) 50%);-webkit-mask-image:radial-gradient(closest-side,#000 80%,transparent 100%);mask-image:radial-gradient(closest-side,#000 80%,transparent 100%)}.rp-key{display:flex;align-items:center;gap:10px;margin-top:12px;color:#a39cb1;font-size:14px}.rp-key i{flex:1;height:8px}' +
    '.rp-tips{display:flex;gap:6px;text-align:center;margin-top:8px}.rp-tips div{flex:1}.rp-tips svg{width:62px;height:62px;overflow:visible}.rp-tips b{display:block;font-weight:600;font-size:16px}.rp-tips span{display:block;color:#a39cb1;font-size:14px;line-height:1.25}' +
    '.rp footer{padding-top:18px;text-align:center}.rp footer p{font-size:14px;color:#a39cb1;margin-bottom:6px}.rp footer a{color:#ece8f2}.rp button{appearance:none;border:0;border-radius:999px;cursor:pointer}.rp footer button{margin-top:10px;padding:15px 44px;background:transparent;color:#ece8f2;box-shadow:inset 0 0 0 1.5px #5b4f78;font:600 18px/1 "Assistant",system-ui,sans-serif}' +
    '.see{display:inline-block;border-radius:999px;background:#b79bff;color:#140a26;font:600 20px/1 "Assistant",system-ui,sans-serif;padding:18px 40px;text-decoration:none;text-align:center}.see[hidden]{display:none}.past-box .rep{color:#b79bff;display:inline-block;padding:6px 0;font-size:15px}';
  document.head.appendChild(css);
  window.addEventListener('hashchange', route);
  route();

  window.Report = {
    ready: function (link, at) { link.href = '#report-' + at; link.hidden = false; if (OPEN_AT_ONCE) link.click(); }
  };
})();
