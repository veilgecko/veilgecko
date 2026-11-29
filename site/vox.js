/* Vox 2: crisp LED-matrix renderer. Scenes paint solids on a small buffer; the GPU scales it up, cuts the dot grid and adds a soft bloom.
   One scheduler draws only what is on screen, within a time budget, and backs off while the page is scrolling. */
(function () {
  const TAU = Math.PI * 2, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const C = { lime: [255, 122, 61], teal: [255, 159, 90], violet: [255, 79, 139], pink: [255, 77, 94], orange: [255, 210, 94], blue: [71, 224, 207], steel: [186, 170, 162], dark: [58, 40, 34], white: [255, 244, 236], black: [8, 4, 3] };
  const col = (c, k = 1, a = 1) => { c = C[c] || c; return `rgba(${Math.min(255, c[0] * k) | 0},${Math.min(255, c[1] * k) | 0},${Math.min(255, c[2] * k) | 0},${a})`; };
  const hash = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

  /* cached dither tiles: a textured fill costs one call instead of thousands */
  const tiles = new Map();
  function dither(g, c, a, dense) {
    const key = c + '|' + (a * 20 | 0) + '|' + dense;
    let t = tiles.get(key);
    if (!t) { t = document.createElement('canvas'); t.width = t.height = 8; const x = t.getContext('2d'); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const on = dense ? (i + j) % 2 === 0 : (i % 2 === 0 && j % 2 === 0); if (on) { x.fillStyle = col(c, 1, a * (.55 + .45 * hash(i * 7 + j * 13))); x.fillRect(i, j, 1, 1); } } tiles.set(key, t); }
    return g.createPattern(t, 'repeat');
  }

  function kit(g, W, H, words) {
    const k = { g, W, H, C, col, hash, TAU };
    const path = pts => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
    k.path = path;
    k.poly = (pts, fill) => { g.fillStyle = fill; path(pts); g.fill(); };
    k.line = (pts, c, w = 1, a = 1, sh = 1) => { g.strokeStyle = col(c, sh, a); g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); };
    k.curve = (a, b, c, d, color, w = 1, al = 1) => { g.strokeStyle = col(color, 1, al); g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.bezierCurveTo(b[0], b[1], c[0], c[1], d[0], d[1]); g.stroke(); };
    const grad = (x0, y0, x1, y1, c, a, b, al = 1) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, col(c, a, al)); gr.addColorStop(1, col(c, b, al)); return gr; };
    k.grad = grad;
    k.rect = (x, y, w, h, c, a = 1, s = 1) => { g.fillStyle = col(c, s, a); g.fillRect(x, y, w, h); };
    k.frame = (x, y, w, h, c, a = 1, lw = .8) => k.line([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], c, lw, a);
    k.speck = (pts, c, a = .4, dense = true) => { g.save(); path(pts); g.clip(); const m = g.getTransform(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = dither(g, c, a, dense); g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.setTransform(m); g.restore(); };
    /* see-through solid: tinted body, dotted grain, bright edge */
    k.glass = (pts, c, fill = .2, edge = .95, grain = .45, lw = .9) => { k.poly(pts, col(c, 1, fill)); if (grain > 0) k.speck(pts, c, grain); if (edge > 0) k.line(pts.concat([pts[0]]), c, lw, edge); };
    k.quad = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    /* solid 3D box: lit top, shaded side, bevelled front with a bright rim */
    k.box = (x, y, w, h, d, c, s = 1) => {
      const dx = d * .8, dy = -d * .55;
      if (d > 0) {
        k.poly([[x, y], [x + dx, y + dy], [x + w + dx, y + dy], [x + w, y]], grad(x, y + dy, x, y, c, .72 * s, 1.08 * s));
        k.poly([[x + w, y], [x + w + dx, y + dy], [x + w + dx, y + h + dy], [x + w, y + h]], grad(x + w, y, x + w + dx, y + h, c, .42 * s, .2 * s));
        k.line([[x + dx, y + dy], [x + w + dx, y + dy], [x + w + dx, y + h + dy], [x + w, y + h]], c, .7, .55, s);
      }
      k.poly(k.quad(x, y, w, h), grad(x, y, x + w * .35, y + h, c, .8 * s, .38 * s));
      if (w > 7 && h > 7) { k.speck(k.quad(x + 1, y + 1, w - 2, h - 2), c, .3 * s); k.frame(x + 2, y + 2, w - 4, h - 4, c, .34 * s, .6); }
      k.frame(x, y, w, h, c, .9, .8);
      k.line([[x, y], [x + w, y]], c, 1.1, 1, 1.45 * s);
    };
    k.slab = (cx, cy, w, d, h, c, s = 1) => k.box(cx - w / 2, cy, w, h, d, c, s);
    k.ell = (x, y, rx, ry, fill) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, TAU); g.fill(); };
    k.ellLine = (x, y, rx, ry, c, w = 1, a = 1, a0 = 0, a1 = TAU) => { g.strokeStyle = col(c, 1, a); g.lineWidth = w; g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, a0, a1); g.stroke(); };
    k.ball = (x, y, r, c, s = 1) => { const gr = g.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r); gr.addColorStop(0, col(c, 1.3 * s)); gr.addColorStop(.65, col(c, .66 * s)); gr.addColorStop(1, col(c, .26 * s)); k.ell(x, y, r, r, gr); };
    k.dot = (x, y, r, c, a = 1, s = 1) => k.ell(x, y, r, r, col(c, s, a));
    k.bolt = (x, y, c = 'white', r = 1.3) => { k.dot(x, y, r, c, .95); k.dot(x + r * .35, y + r * .35, r * .45, 'black', .7); };
    k.vent = (x, y, w, n, c, gap = 3, a = .7) => { for (let i = 0; i < n; i++) { k.rect(x, y + i * gap, w, 1.2, 'black', .85); k.rect(x, y + i * gap + 1.2, w, .7, c, a); } };
    k.leds = (x, y, n, gap, t, c = 'orange', speed = 3) => { for (let i = 0; i < n; i++) k.rect(x + i * gap, y, 1.8, 1.8, hash(i * 3 + (t * speed | 0) * 17 + x) > .5 ? c : 'dark', 1); };
    k.cylV = (x, y, rx, h, c, s = 1) => {
      const gr = g.createLinearGradient(x - rx, 0, x + rx, 0); gr.addColorStop(0, col(c, .28 * s)); gr.addColorStop(.32, col(c, 1.02 * s)); gr.addColorStop(.55, col(c, .55 * s)); gr.addColorStop(1, col(c, .2 * s)); g.fillStyle = gr; g.fillRect(x - rx, y, rx * 2, h);
      k.line([[x - rx, y], [x - rx, y + h]], c, .7, .8); k.line([[x + rx, y], [x + rx, y + h]], c, .7, .55);
      k.ell(x, y + h, rx, rx * .34, col(c, .26 * s)); k.ell(x, y, rx, rx * .34, col(c, .95 * s)); k.ell(x, y, rx * .66, rx * .22, col(c, .45 * s)); k.ellLine(x, y, rx, rx * .34, c, .7, 1);
    };
    k.cylH = (x, y, len, r, c, s = 1) => {
      const gr = g.createLinearGradient(0, y - r, 0, y + r); gr.addColorStop(0, col(c, .45 * s)); gr.addColorStop(.28, col(c, 1.12 * s)); gr.addColorStop(.55, col(c, .55 * s)); gr.addColorStop(1, col(c, .16 * s)); g.fillStyle = gr; g.fillRect(x, y - r, len, r * 2);
      k.line([[x, y - r], [x + len, y - r]], c, .8, .95); k.line([[x, y + r], [x + len, y + r]], c, .7, .55);
      k.ell(x, y, r * .34, r, col(c, .5 * s)); k.ell(x + len, y, r * .34, r, col(c, .88 * s)); k.ell(x + len, y, r * .22, r * .64, col(c, .4 * s)); k.ellLine(x + len, y, r * .34, r, c, .8, 1);
    };
    k.ring = (x, y, r, th, c, s = 1) => {
      const gr = g.createLinearGradient(x - r, y - r, x + r, y + r); gr.addColorStop(0, col(c, 1.3 * s)); gr.addColorStop(.55, col(c, .68 * s)); gr.addColorStop(1, col(c, .3 * s)); g.strokeStyle = gr; g.lineWidth = th; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
      k.ellLine(x, y, r + th / 2, r + th / 2, c, .7, .85 * s); k.ellLine(x, y, Math.max(.5, r - th / 2), Math.max(.5, r - th / 2), c, .6, .5 * s);
      g.strokeStyle = col('white', 1, .75 * s); g.lineWidth = .9; g.beginPath(); g.arc(x, y, r + th / 2 - 1, Math.PI * 1.02, Math.PI * 1.55); g.stroke();
    };
    k.arc = (x, y, r, a0, a1, c, w, a = 1, s = 1) => { g.strokeStyle = col(c, s, a); g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); };
    k.glow = (x, y, r, c, a = .4) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col(c, 1, a)); gr.addColorStop(1, col(c, 1, 0)); k.ell(x, y, r, r, gr); };
    /* textured night backdrop with twinkling stars */
    k.sky = (c, a = .12, stars = 0, t = 0, h = H) => { const m = g.getTransform(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = dither(g, c, a, false); g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.setTransform(m); for (let i = 0; i < stars; i++) k.rect(hash(i) * W, hash(i + 99) * h, 1, 1, i % 7 ? c : 'white', .2 + .55 * Math.abs(Math.sin(t * 1.3 + i))); };
    k.floor = (y, c, a = .3) => { k.line([[0, y], [W, y]], c, .8, a * 2.2); for (let i = 0, yy = y + 4; yy < H; i++, yy += 5 + i * 2.6) k.line([[0, yy], [W, yy]], c, .7, a * (1.1 - i * .08)); for (let i = -14; i <= 14; i++) k.line([[W / 2 + i * W * .045, y], [W / 2 + i * W * .17, H]], c, .6, a * .8); };
    k.shadow = (x, y, rx, ry, c = 'lime', a = .25) => { k.ell(x, y, rx, ry, col(c, 1, a * .5)); k.ell(x, y, rx * .6, ry * .6, col(c, 1, a)); };
    /* text is remembered here and set at full screen resolution after the dot grid, so it is always sharp */
    k.text = (s, x, y, c, z = 1, a = 1, align = 'left') => { const m = g.getTransform(); words.push([String(s), m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f, Math.max(4.2, 7.2 * z * m.a), col(c, 1.08, a * g.globalAlpha), align, Math.atan2(m.b, m.a)]); };
    const MARK = ['......###......', '....#.#.#.#....', '....#######....', '#.#..#####..#.#', '###...###...###', '.##..#####..##.', '..###########..', '...#########...', '......###......', '.....#####.....', '..###########..', '.##..#####..##.', '###....#..#.###', '#.#....##..##.#', '........####...'];
    k.mark = (x, y, z, c, a = 1) => { g.fillStyle = col(c, 1, a); g.beginPath(); MARK.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') g.rect(x + i * z, y + j * z, z * 1.04, z * 1.04); })); g.fill(); };
    return k;
  }

  const panes = [];
  function Pane(canvas, paint, o = {}) {
    const out = canvas.getContext('2d'), buf = document.createElement('canvas'), g = buf.getContext('2d'), glow = document.createElement('canvas'), gg = glow.getContext('2d'), mask = document.createElement('canvas');
    let W = 0, H = 0, box = null, vis = false;
    const p = { canvas, vis: false, last: -1e9, every: o.every || 50, cost: 4 };
    function size(r) {
      if (!r.width || !r.height) return;
      const narrow = innerWidth < 700, cell = o.cell || (narrow ? 1.8 : 2.15), d = Math.min(2, devicePixelRatio || 1);
      const cw = Math.round(r.width * d), ch = Math.round(r.height * d), nW = Math.max(60, Math.round(r.width / cell)), nH = Math.max(30, Math.round(r.height / cell));
      box = r; if (canvas.width === cw && canvas.height === ch && nW === W) return;
      canvas.width = cw; canvas.height = ch; W = nW; H = nH; buf.width = W; buf.height = H; glow.width = Math.max(1, W >> 2); glow.height = Math.max(1, H >> 2);
      mask.width = cw; mask.height = ch; const m = mask.getContext('2d'); m.fillStyle = 'rgba(0,0,0,.8)'; const gap = Math.max(1, Math.round(d * .55));
      for (let i = 0; i <= W; i++) m.fillRect(Math.round(i * cw / W), 0, gap, ch);
      for (let j = 0; j <= H; j++) m.fillRect(0, Math.round(j * ch / H), cw, gap);
    }
    p.draw = ms => {
      if (!box) { size(canvas.getBoundingClientRect()); if (!box) return; }
      const t = still ? 3 : ms / 1000, s = o.w ? Math.min(W / o.w, o.h ? H / o.h : 99) : 1;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
      /* the scene sits centred: wide boxes show more floor and sky on both sides */
      const vw = o.w ? W / s : W, vh = o.w ? H / s : H; g.setTransform(s, 0, 0, s, 0, 0);
      const words = [];
      paint(kit(g, vw, vh, words), t);
      const cw = canvas.width, ch = canvas.height;
      out.globalCompositeOperation = 'source-over'; out.clearRect(0, 0, cw, ch); out.imageSmoothingEnabled = false; out.drawImage(buf, 0, 0, cw, ch);
      out.globalCompositeOperation = 'destination-out'; out.drawImage(mask, 0, 0);
      gg.clearRect(0, 0, glow.width, glow.height); gg.drawImage(buf, 0, 0, glow.width, glow.height);
      out.globalCompositeOperation = 'lighter'; out.imageSmoothingEnabled = true; out.globalAlpha = Math.min(.6, (o.glow ?? .22) + .1); out.drawImage(glow, 0, 0, cw, ch); out.globalAlpha = 1; out.globalCompositeOperation = 'source-over';
      if (words.length) { const f = cw / W; out.textBaseline = 'top'; for (const [s, x, y, size, color, align, turn] of words) { out.font = `700 ${(size * f).toFixed(1)}px "Geist Mono", ui-monospace, Menlo, monospace`; out.textAlign = align; out.fillStyle = color; if (turn) { out.save(); out.translate(x * f, y * f); out.rotate(turn); out.fillText(s, 0, 0); out.restore(); } else out.fillText(s, x * f, y * f); } }
    };
    new ResizeObserver(e => { size(e[0].contentRect); if (p.vis) p.draw(performance.now()); }).observe(canvas);
    new IntersectionObserver(e => { p.vis = e[0].isIntersecting; if (p.vis) p.last = -1e9; }, { rootMargin: '120px' }).observe(canvas);
    panes.push(p); return p;
  }

  /* scheduler: oldest first, stop when this frame's budget is spent; while scrolling the budget is small so the page never stutters */
  let scrolledAt = -1e9; addEventListener('scroll', () => { scrolledAt = performance.now(); }, { passive: true });
  function loop(ms) {
    requestAnimationFrame(loop);
    const moving = ms - scrolledAt < 140, budget = moving ? 3.5 : 9, t0 = performance.now();
    const due = panes.filter(p => p.vis && ms - p.last > (moving ? p.every * 2 : p.every) && !(window.VG_BUSY && !p.priority)).sort((a, b) => a.last - b.last);
    for (const p of due) { const used = performance.now() - t0; if (used > 0 && used + p.cost > budget) break; const s = performance.now(); p.draw(ms); p.cost = p.cost * .8 + (performance.now() - s) * .2; p.last = ms; }
  }
  if (!still) requestAnimationFrame(loop); else addEventListener('load', () => panes.forEach(p => p.draw(0)));
  document.fonts?.load('700 20px "Geist Mono"').then(() => panes.forEach(p => p.vis && p.draw(performance.now()))).catch(() => {});
  window.Vox = { Pane, C, col, hash };
})();
