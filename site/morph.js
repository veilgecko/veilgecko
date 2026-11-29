/* "Change of skin": scrolling breaks the gecko into points of light, which write an email, get scanned into [EMAIL_1]
   and gather into the shield mark. Every point is moved on the graphics card, so each frame costs the page almost nothing. */
(function () {
  const hero = window.VG_HERO, sec = document.querySelector('#morph'), { gecko, PAL } = window.VeilArt;
  if (!hero || !sec) return;
  const cv = document.createElement('canvas'); cv.className = 'morph-fx'; cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl || matchMedia('(prefers-reduced-motion: reduce)').matches) { sec.classList.add('still'); return; }
  document.body.append(cv);
  const VS = `
  attribute vec3 s0, s1, s2, s3; attribute vec4 rnd; attribute float idx;
  uniform vec2 res; uniform vec4 wa, wb; uniform float k, burst, mode, gone, t, base, dpr; uniform mediump float glow;
  uniform vec3 ca, cb; varying vec4 col;
  void main() {
    vec3 a = s0 * wa.x + s1 * wa.y + s2 * wa.z + s3 * wa.w, b = s0 * wb.x + s1 * wb.y + s2 * wb.z + s3 * wb.w;
    float stagger = rnd.x;
    if (mode > 1.5) stagger = clamp((a.x - res.x * .06) / (res.x * .88), 0., 1.) * .96 + rnd.x * .04;      /* the scan changes letters left to right */
    else if (mode > .5) stagger = rnd.x * .75 + (1. - clamp(a.y / res.y, 0., 1.)) * .25;
    float e = clamp((k - stagger * .42) / .58, 0., 1.); e = e * e * e * (e * (e * 6. - 15.) + 10.);
    float arc = sin(e * 3.14159265);
    vec2 p = mix(a.xy, b.xy, e);
    float swirl = rnd.z + e * 2.6, spread = arc * burst * min(res.x, res.y) * .34 * rnd.w;
    p += vec2(cos(swirl), sin(swirl) * .72) * spread;
    float f = 1. / (1. - arc * burst * .64 * rnd.y * rnd.y);                                               /* perspective: some points come very close */
    p = res * .5 + (p - res * .5) * f;
    p += vec2(sin(t * 1.7 + idx), cos(t * 1.3 + idx * 1.7)) * .5;
    float alpha = 1.;
    if (gone > 0.) { float q = gone * gone * (3. - 2. * gone); p += vec2(cos(rnd.z) * q * res.x * .35 * rnd.w, -q * res.y * (.25 + rnd.x * .6)); alpha = 1. - q; }
    float lum = mix(a.z, b.z, e), m = .62 + lum * .66, white = max(0., lum - .84) * 2.4;
    vec3 c = min(vec3(1.), mix(ca, cb, e) * m + white * .6);
    if (mode > 1.5 && e > .04 && e < .96) c = vec3(1., .96, .91);
    float depth = f > 1.8 ? .55 : 1.;
    float size = min(15., base * f);
    if (glow > .5) { size *= 3.4; alpha *= (burst > .3 ? arc : .0) * .13 + .018; }
    col = vec4(c, alpha * depth);
    gl_PointSize = size * dpr;
    gl_Position = vec4(p.x / res.x * 2. - 1., 1. - p.y / res.y * 2., 0., 1.);
  }`;
  const FS = `
  precision mediump float; varying vec4 col; uniform mediump float glow;
  void main() {
    vec2 d = abs(gl_PointCoord - .5);
    float a = col.a;
    if (glow > .5) a *= max(0., 1. - length(gl_PointCoord - .5) * 2.);
    else a *= 1. - smoothstep(.40, .50, max(d.x, d.y));
    gl_FragColor = vec4(col.rgb * a, a);
  }`;
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram(); gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prog)); cv.remove(); sec.classList.add('still'); return; }
  gl.useProgram(prog); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const U = {}; for (const n of ['res', 'wa', 'wb', 'k', 'burst', 'mode', 'gone', 't', 'base', 'dpr', 'glow', 'ca', 'cb']) U[n] = gl.getUniformLocation(prog, n);
  const vbo = gl.createBuffer(), STRIDE = 17;

  const off = document.createElement('canvas'), o = off.getContext('2d', { willReadFrequently: true });
  const caps = [...sec.querySelectorAll('.m-cap')], dotsEl = [...sec.querySelectorAll('.m-steps i')], scan = sec.querySelector('.m-scan');
  let W = 0, H = 0, N = 0, dpr = 1, shapes = null, sm = scrollY, on = false, ready = false, lastMs = 0, lead = 1, run = 1, end = 0, stageNow = -2;
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, mix = (a, b, k) => a + (b - a) * k;
  const rnd = n => { const x = Math.sin(n * 91.7 + 11.3) * 43758.5453; return x - Math.floor(x); };

  /* turn a drawing into exactly N points: {x, y, l}, sorted top to bottom, left to right */
  function sample(draw, step) {
    off.width = W; off.height = H; o.clearRect(0, 0, W, H); draw(o);
    const d = o.getImageData(0, 0, W, H).data, pts = [];
    for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) { const k = ((y | 0) * W + (x | 0)) * 4; if (d[k + 3] > 140) pts.push(x, y, d[k] / 255); }
    return pts;
  }
  function fit(draw, step) {
    let pts = sample(draw, step);
    for (let i = 0; i < 4 && (pts.length / 3 > N * 1.05 || pts.length / 3 < N * .8); i++) { const next = Math.max(1.6, step * Math.sqrt(pts.length / 3 / (N * .95))); if (Math.abs(next - step) < .03) break; step = next; pts = sample(draw, step); }
    const n = pts.length / 3, out = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const j = n ? Math.floor(i * n / N) * 3 : 0; out[i * 3] = n ? pts[j] : W / 2; out[i * 3 + 1] = n ? pts[j + 1] : H / 2; out[i * 3 + 2] = n ? pts[j + 2] : .5; }
    return { data: out, step };
  }
  const word = text => g => {
    let size = Math.min(150, W / (text.length * .62)); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const font = () => { g.font = `700 ${size}px "Geist Mono", ui-monospace, monospace`; }; font(); const m = g.measureText(text).width, max = W * .88; if (m > max) { size *= max / m; font(); }
    g.fillText(text, W / 2, H * .44);
  };
  const shield = g => {
    const r = Math.min(W, H) * .25, X = W / 2, Y = H * .42;
    const outline = s => { g.beginPath(); g.moveTo(X, Y - r * 1.12 * s); g.bezierCurveTo(X + r * .5 * s, Y - r * .86 * s, X + r * .85 * s, Y - r * .82 * s, X + r * s, Y - r * .82 * s); g.bezierCurveTo(X + r * s, Y + r * .25 * s, X + r * .62 * s, Y + r * .88 * s, X, Y + r * 1.16 * s); g.bezierCurveTo(X - r * .62 * s, Y + r * .88 * s, X - r * s, Y + r * .25 * s, X - r * s, Y - r * .82 * s); g.bezierCurveTo(X - r * .85 * s, Y - r * .82 * s, X - r * .5 * s, Y - r * .86 * s, X, Y - r * 1.12 * s); g.closePath(); };
    g.strokeStyle = '#fff'; g.lineWidth = r * .065; outline(1); g.stroke(); g.strokeStyle = '#999'; g.lineWidth = r * .018; outline(.87); g.stroke();
    g.save(); g.translate(X, Y + r * .02); const s = r / 140; g.scale(s, s); g.translate(-100, -106); gecko(g, 1.2, { x: 0, y: .3 }); g.restore();
  };
  const geckoShape = () => { const at = hero.place(), top = at.y + scrollY; return g => { g.save(); g.translate(at.x, top); g.scale(at.s, at.s); g.rotate(at.rot); g.translate(-100, -100); gecko(g, 1.6, { x: 0, y: .4 }); g.restore(); }; };

  function measure() { lead = Math.max(1, sec.offsetTop - 66); run = Math.max(1, sec.offsetHeight - (innerHeight - 66)); end = sec.offsetTop + sec.offsetHeight - innerHeight * .45 + 40; }
  function build() {
    W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; gl.viewport(0, 0, cv.width, cv.height);
    N = W < 700 ? 6000 : 14000;
    shapes = [fit(geckoShape(), 3), fit(word('veilgecko@example.com'), 3), fit(word('[EMAIL_1]'), 3.5), fit(shield, 3)];
    const data = new Float32Array(N * STRIDE);
    for (let i = 0; i < N; i++) { const at = i * STRIDE; shapes.forEach((s, n) => data.set(s.data.subarray(i * 3, i * 3 + 3), at + n * 3)); data.set([rnd(i), rnd(i + 5000), rnd(i + 9000) * 6.2832, .25 + rnd(i + 13000), i], at + 12); }
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    [['s0', 3, 0], ['s1', 3, 3], ['s2', 3, 6], ['s3', 3, 9], ['rnd', 4, 12], ['idx', 1, 16]].forEach(([name, n, at]) => { const loc = gl.getAttribLocation(prog, name); if (loc < 0) return; gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, STRIDE * 4, at * 4); });
    gl.uniform2f(U.res, W, H); gl.uniform1f(U.dpr, dpr);
    measure(); ready = true;
  }
  const one = i => [i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0, i === 3 ? 1 : 0];
  const rgb = c => [c[0] / 255, c[1] / 255, c[2] / 255];

  function draw(s, ms) {
    const p = clamp(s / lead), q = clamp((s - lead) / run), after = (s - lead - run) / (H * .55);
    const warm = PAL.lime, hot = PAL.pink, soft = PAL.orange;
    let A, B, k, burst, ca, cb, mode = 0, sweep = -1;
    if (s < lead) { A = 0; B = 1; k = p; burst = 1; mode = 1; ca = PAL.teal; cb = hot; }
    else if (q < .26) { A = B = 1; k = 0; burst = 0; ca = cb = hot; }
    else if (q < .54) { A = 1; B = 2; k = (q - .26) / .28; burst = .12; mode = 2; ca = hot; cb = warm; sweep = k; }
    else if (q < .68) { A = B = 2; k = 0; burst = 0; ca = cb = warm; }
    else if (q < .9) { A = 2; B = 3; k = (q - .68) / .22; burst = .8; ca = warm; cb = soft; }
    else { A = B = 3; k = 0; burst = 0; ca = cb = soft; }
    const e = k * k * (3 - 2 * k), base = Math.max(1.7, Math.min(5, mix(shapes[A].step, shapes[B].step, e) * .92));
    gl.uniform4fv(U.wa, one(A)); gl.uniform4fv(U.wb, one(B)); gl.uniform1f(U.k, k); gl.uniform1f(U.burst, burst); gl.uniform1f(U.mode, mode);
    gl.uniform1f(U.gone, clamp(after)); gl.uniform1f(U.t, ms / 1000); gl.uniform1f(U.base, base); gl.uniform3fv(U.ca, rgb(ca)); gl.uniform3fv(U.cb, rgb(cb));
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(U.glow, 1); gl.drawArrays(gl.POINTS, 0, N);
    gl.uniform1f(U.glow, 0); gl.drawArrays(gl.POINTS, 0, N);
    if (scan) { const showScan = sweep > .002 && sweep < .998; scan.style.opacity = showScan ? 1 : 0; if (showScan) scan.style.transform = `translate3d(${(W * .04 + sweep * W * .92).toFixed(1)}px,0,0)`; }
    const show = s >= lead * .86 && after < .35, stage = show ? (q < .4 ? 0 : q < .78 ? 1 : 2) : -1;
    if (stage !== stageNow) { stageNow = stage; caps.forEach((el, i) => el.classList.toggle('on', i === stage)); dotsEl.forEach((el, i) => el.classList.toggle('on', i <= stage)); sec.classList.toggle('live', show); }
  }

  function frame(ms) {
    requestAnimationFrame(frame);
    if (!ready) return;
    const dt = Math.min(.05, (ms - lastMs) / 1000 || .016); lastMs = ms;
    const y = scrollY; sm += (y - sm) * (1 - Math.exp(-dt * 11)); if (Math.abs(y - sm) < .35) sm = y;
    const want = sm > 3 && sm < end;
    window.VG_BUSY = want && sm > lead * .12 && sm < lead + run;       /* the other pictures rest while the points are on stage */
    if (!want) { if (on) { on = false; gl.clear(gl.COLOR_BUFFER_BIT); cv.style.visibility = 'hidden'; if (scan) scan.style.opacity = 0; stageNow = -1; caps.forEach(el => el.classList.remove('on')); } if (sm <= 3 && hero.hidden) { hero.hidden = false; hero.redraw(); } return; }
    if (!on) { on = true; cv.style.visibility = 'visible'; }
    if (!hero.hidden) { hero.hidden = true; hero.redraw(); }
    draw(sm, ms);
  }
  cv.style.visibility = 'hidden';
  let wait; addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { if (innerWidth !== W || Math.abs(innerHeight - H) > 120) build(); else measure(); }, 180); });
  addEventListener('load', measure);
  const fonts = document.fonts ? document.fonts.load('700 100px "Geist Mono"').catch(() => {}).then(() => document.fonts.ready) : Promise.resolve();
  fonts.then(() => { dispatchEvent(new Event('resize')); setTimeout(() => { build(); requestAnimationFrame(frame); }, 150); });
})();
