/* "Your sessions", used by both apps: a short record of each session, kept only in this browser on this device.
   A button with data-past="camera" (or "chest") opens the list; it stays hidden until there is a session to show.
   SessionHistory.add(app, { at, min, score, bpm, hrv, asked, note, itself, when, r }): score, bpm and hrv are null when the reading was not clear.
   r holds the details that the report of the session is drawn from (see report.js).
   Only the chest app gives hrv: RMSSD in ms, at rest before the waves. */
(function () {
  'use strict';
  var KEEP = 500, NS = 'http://www.w3.org/2000/svg', button = document.querySelector('[data-past]'), app = button.dataset.past, box = null, asked = 0, last = null;

  function key(name) { return 'sessions-' + name; }
  function read(name) {
    try { var list = JSON.parse(localStorage.getItem(key(name))); return Array.isArray(list) ? list : []; } catch (e) { return []; }
  }
  function refresh() { var n = read(app).length; button.hidden = !n; button.textContent = 'Your sessions (' + n + ')'; }

  function el(tag, text, cls) { var d = document.createElement(tag); if (text != null) d.textContent = text; if (cls) d.className = cls; return d; }
  function when(at) { return new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }

  /* The scores one after another, 0 to 100. The list under it holds the same numbers. */
  function chart(list) {
    var pts = list.filter(function (s) { return s.score != null; }).slice(-30), W = 320, H = 110, L = 28, svg = document.createElementNS(NS, 'svg');
    function add(tag, at, text) { var n = document.createElementNS(NS, tag); for (var k in at) n.setAttribute(k, at[k]); if (text != null) n.textContent = text; svg.appendChild(n); return n; }
    function X(i) { return L + 8 + (W - L - 16) * i / (pts.length - 1); }
    function Y(v) { return H - 8 - (H - 16) * v / 100; }
    if (pts.length < 2) return null;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Resonance in your last ' + pts.length + ' sessions, listed below');
    [0, 50, 100].forEach(function (v) {
      add('line', { x1: L, x2: W, y1: Y(v), y2: Y(v), stroke: '#322d3d' });
      add('text', { x: L - 6, y: Y(v) + 4, fill: '#a39cb1', 'font-size': 11, 'text-anchor': 'end' }, v);
    });
    add('polyline', { points: pts.map(function (s, i) { return X(i) + ',' + Y(s.score); }).join(' '), fill: 'none', stroke: '#b79bff', 'stroke-width': 2, 'stroke-linejoin': 'round' });
    pts.forEach(function (s, i) {
      var c = add('circle', { cx: X(i), cy: Y(s.score), r: 4, fill: '#b79bff', stroke: '#17141d', 'stroke-width': 2 }), t = document.createElementNS(NS, 'title');
      t.textContent = when(s.at) + ': ' + s.score; c.appendChild(t);
    });
    return svg;
  }

  function row(s) {
    var li = el('li'), top = el('div'), said = [];
    top.appendChild(el('span', when(s.at) + ' · ' + s.min + ' min'));
    top.appendChild(el('b', s.score == null ? 'Not clear' : s.score));
    li.appendChild(top);
    if (s.bpm) said.push('Pulse ' + s.bpm);
    if (s.hrv) said.push('HRV ' + s.hrv + ' ms');
    if (s.asked != null) said.push(s.asked ? 'Hypnagogic state: yes' : 'Hypnagogic state: no');
    if (s.itself) said.push(s.itself);
    if (s.when) said.push(s.when);
    if (said.length) li.appendChild(el('small', said.join(' · ')));
    if (s.note) li.appendChild(el('p', s.note));
    if (s.r) { var a = el('a', 'See report', 'rep'); a.href = '#report-' + s.at; a.onclick = function () { box.close(); }; li.appendChild(a); }
    return li;
  }

  /* One HRV reading says little, so the last seven days are set against the time before. */
  function trend(list) {
    var week = Date.now() - 7 * 864e5, all = list.filter(function (s) { return s.hrv; }), now = all.filter(function (s) { return s.at >= week; }), past = all.filter(function (s) { return s.at < week; });
    function mean(a) { return Math.round(a.reduce(function (n, s) { return n + s.hrv; }, 0) / a.length) + ' ms (' + a.length + ' sessions)'; }
    if (!all.length) return null;
    if (now.length < 3) return 'HRV at rest: three sessions in a week give an average to follow.';
    return 'HRV at rest, last 7 days: ' + mean(now) + '. ' + (past.length < 3 ? 'Next week you can compare.' : 'Before that: ' + mean(past) + '.');
  }

  function save() {
    var NL = String.fromCharCode(13, 10), cols = ['at', 'min', 'score', 'bpm', 'hrv', 'asked', 'itself', 'when', 'note'];
    function cell(v) { return v == null ? '' : typeof v === 'string' ? '"' + v.replace(/"/g, '""') + '"' : v; }
    var text = 'started,minutes,resonance_0_100,pulse_bpm,hrv_rest_ms,hypnagogic,came_by_itself,when,note' + NL + read(app).map(function (s) {
      return cols.map(function (c) { return cell(c === 'at' ? new Date(s.at).toISOString() : s[c]); }).join(',');
    }).join(NL) + NL;
    var a = el('a'); a.href = URL.createObjectURL(new Blob([String.fromCharCode(0xfeff) + text], { type: 'text/csv' })); a.download = app + '-sessions.csv';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  function open() {
    var list = read(app), pic = chart(list), ul = el('ul'), foot = el('div', null, 'past-foot'), keep = el('button', 'Save as file'), wipe = el('button', 'Delete all'), shut = el('button', 'Close');
    if (!box) {
      box = el('dialog', null, 'past-box'); document.body.appendChild(box);
      box.addEventListener('click', function (e) { if (e.target === box) box.close(); });         // a tap beside the list closes it
    }
    box.textContent = ''; asked = 0;
    box.appendChild(el('h2', 'Your sessions'));
    box.appendChild(el('p', 'Resonance, 0 to 100. Compare sessions of the same length, in the same place and light.'));
    if (pic) box.appendChild(pic);
    if (trend(list)) box.appendChild(el('p', trend(list)));
    list.slice().reverse().forEach(function (s) { ul.appendChild(row(s)); });
    box.appendChild(ul);
    box.appendChild(el('p', 'Kept only in this browser. Clearing its data deletes them, and some browsers do so after a week without a visit, so save a file now and then.'));
    [shut, keep, wipe].forEach(function (b) { b.type = 'button'; foot.appendChild(b); });
    shut.onclick = function () { box.close(); };
    keep.onclick = save;
    wipe.onclick = function () {
      if (!asked++) { wipe.textContent = 'Tap again to delete'; return; }
      try { localStorage.removeItem(key(app)); } catch (e) {}
      last = null;
      box.close(); refresh();
    };
    box.appendChild(foot); box.showModal(); box.scrollTop = 0;
  }

  var css = el('style', '.past{appearance:none;background:none;border:0;box-shadow:none;padding:6px 4px;color:#ece8f2;font:inherit;font-size:inherit;text-decoration:underline;cursor:pointer}.past[hidden]{display:none}' +
    '.past-box{width:min(94vw,420px);max-height:88vh;overflow:auto;border:1px solid #322d3d;border-radius:16px;padding:18px;background:#17141d;color:#ece8f2;text-align:left;font-size:15px;line-height:1.4}' +
    '.past-box::backdrop{background:rgba(0,0,0,.7)}.past-box h2{margin:0 0 4px;font-size:20px;font-weight:600;color:#ece8f2}.past-box p{margin:4px 0;color:#a39cb1;font-size:14px;max-width:none}' +
    '.past-box svg{display:block;width:100%;margin:10px 0}.past-box ul{list-style:none;margin:8px 0;padding:0}.past-box li{padding:9px 0;border-top:1px solid #322d3d}' +
    '.past-box li div{display:flex;justify-content:space-between;gap:12px;font-variant-numeric:tabular-nums}.past-box small{display:block;color:#a39cb1;font-size:13px}.past-box li p{color:#ece8f2;overflow-wrap:anywhere;white-space:pre-line}' +
    '.past-foot{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.past-foot button{appearance:none;flex:1 1 auto;border:0;border-radius:999px;padding:11px 14px;background:transparent;color:#ece8f2;box-shadow:inset 0 0 0 1.5px #5b4f78;font-family:inherit;font-weight:600;font-size:14px;line-height:1.1;cursor:pointer}');
  document.head.appendChild(css);
  button.addEventListener('click', open);
  refresh();

  window.SessionHistory = {
    add: function (name, s) {
      var list = read(name); list.push(s); last = s;                                            // the newest can be shown even where nothing can be stored
      try { localStorage.setItem(key(name), JSON.stringify(list.slice(-KEEP))); } catch (e) {}
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) {}   // ask the browser not to clear it by itself
      refresh();
    },
    list: function (name) { var list = read(name); if (last && !list.some(function (s) { return s.at === last.at; })) list.push(last); return list; },
    find: function (name, at) { return this.list(name).filter(function (s) { return s.at === at; })[0] || null; }
  };
})();
