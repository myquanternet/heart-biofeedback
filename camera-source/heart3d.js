/* The 3D heart of both apps. It turns slowly by itself and can be turned with a finger or the mouse.
   Heart3D(box) puts it in place of the picture inside the box. The colour comes from the box's own --h (hue) and --s (saturation).
   The picture stays if the browser has no WebGL or the files do not load. */
(function () {
  'use strict';
  var TURN = 16;                                                  // seconds for one full turn
  var FRONT = Math.PI / 2;                                        // the side of the model that faces us at the start
  var files = null;
  function load() {
    return files || (files = Promise.all([
      fetch('/heart3d.bin').then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }),
      new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = '/heart3d.webp'; })
    ]));
  }

  var VERTEX = 'attribute vec3 p;attribute vec3 n;attribute vec2 t;uniform vec2 yaw;uniform vec2 tilt;varying vec3 N;varying vec3 P;varying vec2 T;' +
    'vec3 turn(vec3 v){v=vec3(yaw.x*v.x+yaw.y*v.z,v.y,yaw.x*v.z-yaw.y*v.x);return vec3(v.x,tilt.x*v.y-tilt.y*v.z,tilt.x*v.z+tilt.y*v.y);}' +
    'void main(){N=turn(n);P=turn(p);T=t;float w=4.2-P.z;gl_Position=vec4(P.xy*3.55,(4.2-w)*.5*w*.2,w);}';
  // Glass-like: the surface picture tinted with the colour, soft light from above, two bright windows mirrored in it, and a glowing edge.
  var FRAGMENT = 'precision highp float;varying vec3 N;varying vec3 P;varying vec2 T;uniform sampler2D skin;uniform vec3 tint;' +
    'float lamp(vec3 r,vec3 d,float a,float b){return smoothstep(a,b,dot(r,normalize(d)));}' +
    'void main(){vec3 n=normalize(N),v=normalize(vec3(0.,0.,4.2)-P),r=reflect(-v,n);float g=texture2D(skin,T).r;' +
    'vec3 c=g<.5?2.*g*tint:1.-2.*(1.-g)*(1.-tint);' +
    'float f=pow(1.-max(dot(n,v),0.),3.);' +
    'float l=.42+.62*max(dot(n,normalize(vec3(-.45,.75,.65))),0.)+.18*max(dot(n,normalize(vec3(.8,-.3,.4))),0.);' +
    'float s=.75*lamp(r,vec3(-.6,.8,.6),.9,.985)+.3*lamp(r,vec3(.9,.25,.5),.93,.99)+.12*smoothstep(-.2,1.,r.y);' +
    'c=c*l+s*(.35+.65*g)*mix(vec3(1.),tint,.25)+f*tint*.75;gl_FragColor=vec4(c,1.);}';

  function rgb(h, s) {                                            // hsl(h s 50%) as three numbers from 0 to 1
    function ch(k) { k = (k + h / 30) % 12; return 0.5 - s / 2 * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }
    return [ch(0), ch(8), ch(4)];
  }

  function start(box, cv, gl, bin, im) {
    var head = new Uint32Array(bin, 0, 2), nv = head[0], ni = head[1], prog = gl.createProgram();
    [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]].forEach(function (x) {
      var sh = gl.createShader(x[0]); gl.shaderSource(sh, x[1]); gl.compileShader(sh); gl.attachShader(prog, sh);
    });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(bin, 8, nv * 16), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(bin, 8 + nv * 16, ni * 2), gl.STATIC_DRAW);
    [['p', 3, gl.SHORT, 0], ['n', 3, gl.BYTE, 8], ['t', 2, gl.UNSIGNED_SHORT, 12]].forEach(function (a) {
      var at = gl.getAttribLocation(prog, a[0]); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, a[1], a[2], true, 16, a[3]);
    });
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, im);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
    var uYaw = gl.getUniformLocation(prog, 'yaw'), uTilt = gl.getUniformLocation(prog, 'tilt'), uTint = gl.getUniformLocation(prog, 'tint');

    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var auto = still ? 0 : 2 * Math.PI / TURN, yaw = 0, speed = auto, held = null, last = 0, lost = false;
    box.addEventListener('pointerdown', function (e) {
      if (held) return;
      held = { id: e.pointerId, x: e.clientX, t: e.timeStamp }; speed = 0;
      try { box.setPointerCapture(e.pointerId); } catch (x) {}
    });
    box.addEventListener('pointermove', function (e) {
      if (!held || e.pointerId !== held.id) return;
      var a = (e.clientX - held.x) / box.clientWidth * Math.PI, dt = Math.max(0.008, (e.timeStamp - held.t) / 1000);
      yaw += a; speed = Math.max(-8, Math.min(8, 0.6 * speed + 0.4 * a / dt)); held.x = e.clientX; held.t = e.timeStamp;
    });
    function release(e) { if (held && e.pointerId === held.id) { if (e.timeStamp - held.t > 120) speed = 0; held = null; } }
    box.addEventListener('pointerup', release); box.addEventListener('pointercancel', release);
    cv.addEventListener('webglcontextlost', function () { lost = true; cv.remove(); box.classList.remove('is-3d'); });   // the picture comes back

    function draw(now) {
      if (lost) return;
      requestAnimationFrame(draw);
      if (now - last < 30) return;                                // about 30 pictures a second are enough, and spare the battery
      var dt = Math.min(0.1, (now - last) / 1000), w = box.clientWidth; last = now;
      if (!w) return;                                             // out of sight
      if (!held) { speed += (auto - speed) * (1 - Math.exp(-dt / 0.9)); yaw += speed * dt; }
      var px = Math.round(w * Math.min(2, window.devicePixelRatio || 1));
      if (cv.height !== px) { cv.width = cv.height = px; gl.viewport(0, 0, px, px); }
      var css = getComputedStyle(box), h = parseFloat(css.getPropertyValue('--h')) || 0, s = parseFloat(css.getPropertyValue('--s'));
      gl.uniform2f(uYaw, Math.cos(yaw + FRONT), Math.sin(yaw + FRONT)); gl.uniform2f(uTilt, Math.cos(0.1), Math.sin(0.1));
      gl.uniform3fv(uTint, rgb(h, isNaN(s) ? 0.85 : s / 100));
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.drawElements(gl.TRIANGLES, ni, gl.UNSIGNED_SHORT, 0);
    }
    requestAnimationFrame(draw);
    return true;
  }

  window.Heart3D = function (box) {
    var cv = document.createElement('canvas'), gl = null; cv.width = cv.height = 1;
    try { gl = cv.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' }); } catch (e) {}
    if (!gl) return;
    load().then(function (f) {
      if (!start(box, cv, gl, f[0], f[1])) return;
      cv.setAttribute('aria-hidden', 'true'); box.appendChild(cv); box.classList.add('is-3d');
    }).catch(function () {});
  };
})();
