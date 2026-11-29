/* LED-dot scenes: shapes are painted as light maps on a small grid, then drawn as dots. */
(function () {
  const TAU = Math.PI * 2, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PAL = { lime: [255, 122, 61], teal: [255, 159, 90], violet: [255, 79, 139], pink: [255, 77, 94], orange: [255, 210, 94], blue: [71, 224, 207] };
  const bez = (p, t) => { const u = 1 - t; return [0, 1].map(i => u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i]); };
  const blobs = new Map();
  function ball(g, x, y, r, hi, lo) {
    const key = ((hi / 8) | 0) * 64 + ((lo / 8) | 0); let sp = blobs.get(key);
    if (!sp) { sp = document.createElement('canvas'); sp.width = sp.height = 64; const c = sp.getContext('2d'), gr = c.createRadialGradient(21, 19, 2, 32, 32, 32); gr.addColorStop(0, `rgb(${hi},${hi},${hi})`); gr.addColorStop(1, `rgb(${lo},${lo},${lo})`); c.fillStyle = gr; c.beginPath(); c.arc(32, 32, 31.5, 0, TAU); c.fill(); blobs.set(key, sp); }
    g.drawImage(sp, x - r, y - r, r * 2, r * 2);
  }
  function tube(g, pts, r0, r1, hi, lo, n = 60) { for (let i = 0; i <= n; i++) { const t = i / n, [x, y] = bez(pts, t); ball(g, x, y, r0 + (r1 - r0) * t, hi, lo); } }
  const hash = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
  /* top-down gecko in a 200x200 box, head up. pose: {gait: walk phase, walk: 0..1, spread: leap stretch 0..1} */
  function gecko(g, time, look, pose = {}) {
    const walk = pose.walk || 0, ph = pose.gait || 0, sp = pose.spread || 0;
    const sway = Math.sin(time * 1.3) * 4 * (1 - walk) + Math.sin(ph) * 13 * walk;
    const wig = y => Math.sin(ph + (y - 60) * .045) * 4.5 * walk;
    const leg = (hip, knee, foot, fa, pair, side) => {
      const step = Math.sin(ph + pair * Math.PI) * walk, lift = Math.max(0, Math.cos(ph + pair * Math.PI)) * walk;
      const f = [foot[0] + side * (sp * 9 - lift * 6), foot[1] + step * 17 + (foot[1] < 100 ? -sp * 14 : sp * 16)];
      const k = [knee[0] + side * sp * 5, knee[1] + step * 7], h = [hip[0] + wig(hip[1]), hip[1]];
      tube(g, [h, k, k, [(k[0] + f[0]) / 2, (k[1] + f[1]) / 2]], 8.6, 5.6, 178, 48, 30);
      tube(g, [[(k[0] + f[0]) / 2, (k[1] + f[1]) / 2], f, f, f], 5.6, 4.2, 170, 52, 14);
      ball(g, k[0], k[1], 5.2, 215, 55);
      ball(g, f[0], f[1], 5.4, 200, 70);
      for (let t = -2; t <= 2; t++) {                       /* five toes with joints and round pads */
        const an = fa + t * .46, len = 15.5 - Math.abs(t) * 1.4, m = [f[0] + Math.cos(an) * len * .55, f[1] + Math.sin(an) * len * .55], e = [f[0] + Math.cos(an + t * .07) * len, f[1] + Math.sin(an + t * .07) * len];
        tube(g, [f, m, m, e], 2.5, 1.5, 165, 68, 14); ball(g, m[0], m[1], 2, 205, 80); ball(g, e[0], e[1], 3.5, 245, 100); ball(g, e[0] + .4, e[1] + .5, 1.2, 120, 80);
      }
    };
    leg([91, 76], [64, 82], [55, 56], -2.15, 0, -1); leg([109, 76], [136, 82], [145, 56], -.99, 1, 1);
    leg([91, 120], [63, 120], [57, 148], 2.35, 1, -1); leg([109, 120], [137, 120], [143, 148], .79, 0, 1);
    /* tail with rings */
    const t1 = [[100 + wig(128), 128], [100 + sway, 163], [96 + sway * 1.7, 191], [127 + sway * 1.4, 187]], t2 = [t1[3], [152 + sway, 182], [156 + sway, 153], [136 + sway * .6, 156]];
    tube(g, t1, 13.5, 5.6, 205, 48, 80); tube(g, t2, 5.6, 1.5, 195, 60, 60);
    for (let i = 1; i < 9; i++) { const [x, y] = bez(t1, i / 9); ball(g, x, y, (13.5 - 7.9 * i / 9) * .74, i % 2 ? 238 : 100, i % 2 ? 90 : 40); }
    for (let i = 1; i < 6; i++) { const [x, y] = bez(t2, i / 6.4); ball(g, x, y, (5.6 - 4.1 * i / 6.4) * .8, i % 2 ? 230 : 95, 55); }
    /* body */
    tube(g, [[100, 62], [97 + wig(80), 80], [103 + wig(108), 108], [100 + wig(132), 132]], 15.5, 13.5, 228, 46, 70);
    tube(g, [[100 + wig(76), 76], [98 + wig(90), 90], [102 + wig(104), 104], [100 + wig(118), 118]], 18.5, 17, 236, 50, 46);
    /* skin: pebbled scales, darker saddle patches, bright spine */
    for (let i = 0; i < 230; i++) { const y = 62 + hash(i) * 72, half = 15 + 3.5 * Math.sin((y - 62) / 72 * Math.PI), u = hash(i + 400) * 2 - 1, x = 100 + wig(y) + u * half * .93;
      const lum = hash(i + 900) > .5 ? 232 - Math.abs(u) * 90 : 108 - Math.abs(u) * 50; ball(g, x, y, .9 + hash(i + 50) * 1.15, lum, lum * .5); }
    for (let i = 0; i < 5; i++) { const y = 74 + i * 13.5; for (const side of [-1, 1]) { ball(g, 100 + wig(y) + side * (8.5 - i * .5), y + 2, 4.6, 96, 38); ball(g, 100 + wig(y) + side * (8 - i * .5), y + 1.2, 2.2, 150, 70); } }
    for (let i = 0; i < 17; i++) { const y = 64 + i * 4.4; ball(g, 100 + wig(y), y, 2.1 - i * .03, 255, 200); }
    /* neck and wedge head */
    tube(g, [[100, 40], [100, 48], [100, 55], [100 + wig(64), 66]], 12.5, 13, 220, 62, 30);
    ball(g, 100, 45, 21.5, 232, 55); tube(g, [[100, 44], [100, 35], [100, 28], [100, 21]], 17, 7, 236, 66, 36);
    for (let i = 0; i < 80; i++) { const y = 22 + hash(i + 7) * 38, half = y < 36 ? 7 + (y - 22) * .7 : 18, x = 100 + (hash(i + 77) * 2 - 1) * half * .8; ball(g, x, y, .8 + hash(i) * .9, hash(i + 5) > .5 ? 220 : 105, 60); }
    g.strokeStyle = 'rgba(34,34,34,.9)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(100, 24); g.lineTo(100, 52); g.stroke();
    for (const s of [-1, 1]) {                              /* bulging eyes with slit pupils and lids */
      const ex = 100 + s * 17.5, ey = 37;
      ball(g, ex, ey, 12.6, 150, 38); ball(g, ex + s * .6, ey, 10.2, 255, 135);
      const px = ex + s * .6 + look.x * 3.2, py = ey + look.y * 3.2;
      g.fillStyle = 'rgb(14,14,14)'; g.beginPath(); g.ellipse(px, py, 2.5, 7, s * .18, 0, TAU); g.fill();
      ball(g, px - 2.6, py - 3.2, 2.1, 255, 238); ball(g, px + 2.2, py + 3.4, 1, 235, 200);
      g.strokeStyle = 'rgb(236,236,236)'; g.lineWidth = 1.6; g.beginPath(); g.arc(ex + s * .6, ey, 11, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      ball(g, 100 + s * 4.6, 22.5, 1.9, 46, 20); ball(g, 100 + s * 11, 56, 3.2, 70, 34);
    }
  }
  function Scene(canvas, opt) {
    const gb = document.createElement('canvas'), gg = gb.getContext('2d'), tb = document.createElement('canvas'), tg = tb.getContext('2d');
    let color = opt.color || 'teal', from = color, born = -9, look = { x: 0, y: .3 }, aim = { x: 0, y: .3 }, rect = canvas.getBoundingClientRect(), pane = null;
    const api = { hidden: false };
    addEventListener('pointermove', e => { rect = canvas.getBoundingClientRect(); const c = opt.place(rect.width, rect.height), dx = e.clientX - rect.left - c.x, dy = e.clientY - rect.top - c.y, m = Math.hypot(dx, dy) || 1; aim = { x: dx / m, y: dy / m }; }, { passive: true });
    function paint(k, t) {
      const W = k.W, H = k.H, g = k.g;
      if (opt.backdrop) opt.backdrop(k, t);
      if (api.hidden) return;
      look.x += (aim.x - look.x) * .16; look.y += (aim.y - look.y) * .16;
      const css = canvas.clientWidth || rect.width, cssH = canvas.clientHeight || rect.height, cell = css / W, p = opt.place(css, cssH);
      if (gb.width !== W || gb.height !== H) { gb.width = tb.width = W; gb.height = tb.height = H; }
      gg.setTransform(1, 0, 0, 1, 0, 0); gg.clearRect(0, 0, W, H); gg.setTransform(p.s / cell, 0, 0, p.s / cell, p.x / cell, p.y / cell); gg.rotate(p.rot || 0); gg.translate(-100, -100); gecko(gg, t, look);
      const wave = Math.min(1, (t - born) / .75), edge = H * Math.min(1, wave * 1.25);
      tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, W, H); tg.drawImage(gb, 0, 0);
      tg.globalCompositeOperation = 'multiply';
      tg.fillStyle = `rgb(${PAL[from]})`; tg.fillRect(0, 0, W, H); tg.fillStyle = `rgb(${PAL[color]})`; tg.fillRect(0, 0, W, wave >= 1 ? H : edge);
      tg.globalCompositeOperation = 'lighter'; tg.globalAlpha = .3; tg.drawImage(gb, 0, 0); tg.globalAlpha = 1; tg.drawImage(tb, 0, 0, W, H); tg.globalAlpha = 1;
      tg.globalCompositeOperation = 'destination-in'; tg.drawImage(gb, 0, 0);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(tb, 0, 0); if (wave < 1) { g.fillStyle = 'rgba(255,244,230,.9)'; g.fillRect(W * .2, edge, W * .6, 1.5); } g.restore();
    }
    pane = window.Vox.Pane(canvas, paint, { cell: opt.cell, every: 33, glow: .2 });
    pane.priority = true;
    Object.assign(api, { place: () => { const r = canvas.getBoundingClientRect(), p = opt.place(r.width, r.height); return { x: r.left + p.x, y: r.top + p.y, s: p.s, rot: p.rot || 0 }; }, get color() { return color; }, redraw: () => pane.draw(performance.now()), paint(name) { if (!PAL[name] || name === color) return; from = color; color = name; born = performance.now() / 1000; } });
    return api;
  }
  window.VeilArt = { Scene, PAL, gecko };
})();
