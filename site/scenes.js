/* All illustrations, painted in code. 1 design unit is about 1 LED dot, so small details stay crisp. */
(function () {
  const S = {}, size = {};
  const def = (n, w, h, f) => { S[n] = f; size[n] = [w, h]; };
  const bob = (t, p = 0, a = 1.5) => Math.sin(t * 1.6 + p) * a;
  const TAU = Math.PI * 2, ease = v => v < 0 ? 0 : v > 1 ? 1 : v * v * (3 - 2 * v);

  /* ---------- shared parts ---------- */
  const corners = (k, x, y, w, h, c = 'white') => { for (const [a, b] of [[x + 3, y + 3], [x + w - 3, y + 3], [x + 3, y + h - 3], [x + w - 3, y + h - 3]]) k.bolt(a, b, c, 1.1); };
  const plate = (k, x, y, w, h, d, c, s = 1) => { k.box(x, y, w, h, d, c, s); if (w > 16 && h > 12) corners(k, x, y, w, h); };
  const screen = (k, x, y, w, h, c) => { k.rect(x - 2, y - 2, w + 4, h + 4, 'black', 1); k.frame(x - 2, y - 2, w + 4, h + 4, c, .95, 1); k.rect(x, y, w, h, c, .08); for (let j = y + 1; j < y + h; j += 3) k.rect(x, j, w, .8, c, .07); };
  const codeLines = (k, x, y, w, rows, t, a, b, gap = 6) => { for (let r = 0; r < rows; r++) { let px = x + (r % 3) * 5; for (let i = 0; i < 9; i++) { const len = 3 + (k.hash(r * 17 + i) * 11 | 0); if (px + len > x + w) break; if ((r * 9 + i) < ((t * 12) % (rows * 9 + 24))) k.rect(px, y + r * gap, len, 2, k.hash(r * 5 + i * 3) > .74 ? b : a, .95); px += len + 3; } } };
  const cable = (k, a, b, c, d, color, t, packets = 1) => { k.curve(a, b, c, d, 'black', 5, .9); k.curve(a, b, c, d, color, 2.4, .85); k.curve([a[0], a[1] - 1], [b[0], b[1] - 1], [c[0], c[1] - 1], [d[0], d[1] - 1], 'white', .6, .45); for (let i = 0; i < packets; i++) { const u = (t * .45 + i / packets) % 1, v = 1 - u, x = v * v * v * a[0] + 3 * v * v * u * b[0] + 3 * v * u * u * c[0] + u * u * u * d[0], y = v * v * v * a[1] + 3 * v * v * u * b[1] + 3 * v * u * u * c[1] + u * u * u * d[1]; k.glow(x, y, 7, 'orange', .5); k.rect(x - 1.6, y - 1.6, 3.2, 3.2, 'white'); } };
  const girder = (k, x, y, w, h, c = 'steel') => { k.glass(k.quad(x, y, w, h), c, .16, .9, .35); const horizontal = w > h, n = Math.floor((horizontal ? w : h) / (horizontal ? h : w)); for (let i = 0; i < n; i++) { const o = i * (horizontal ? h : w); if (horizontal) { k.line([[x + o, y + h], [x + o + h, y]], c, .7, .6); k.line([[x + o, y], [x + o, y + h]], c, .7, .45); } else { k.line([[x, y + o + w], [x + w, y + o]], c, .7, .6); k.line([[x, y + o], [x + w, y + o]], c, .7, .45); } } };
  const motes = (k, t, n, c, x, y, w, h) => { for (let i = 0; i < n; i++) { const u = (k.hash(i) + t * (.02 + .03 * k.hash(i + 3))) % 1; k.rect(x + k.hash(i + 9) * w + Math.sin(t + i) * 3, y + h - u * h, 1.1, 1.1, c, .7 * Math.sin(u * Math.PI)); } };
  const cube = (k, x, y, s, c, bright, icon) => { k.box(x, y, s, s, s * .42, c, bright ? 1.2 : .78); k.rect(x + 4, y + 4, s - 8, s - 8, 'black', .72); k.frame(x + 4, y + 4, s - 8, s - 8, c, bright ? 1 : .6, .8); icon(x + s / 2, y + s / 2, bright ? 'white' : c); };
  const ICON = {
    chat: (k, x, y, c) => { k.frame(x - 8, y - 6, 16, 10, c, 1, 1.4); k.poly([[x - 4, y + 4], [x - 6, y + 8], [x, y + 4]], k.col(c)); for (let i = 0; i < 3; i++) k.rect(x - 5 + i * 4, y - 2, 2, 2, c); },
    shield: (k, x, y, c) => { k.line([[x, y - 8], [x + 8, y - 5], [x + 6, y + 4], [x, y + 9], [x - 6, y + 4], [x - 8, y - 5], [x, y - 8]], c, 1.5, 1); k.line([[x - 3.5, y], [x - 1, y + 3], [x + 4, y - 3]], c, 1.8, 1); },
    check: (k, x, y, c) => { k.ellLine(x, y, 8, 8, c, 1.4, 1); k.line([[x - 4, y], [x - 1, y + 3], [x + 4.5, y - 3.5]], c, 2, 1); },
    chart: (k, x, y, c) => { [5, 9, 7, 13].forEach((h, i) => k.rect(x - 8 + i * 4.6, y + 7 - h, 3, h, c)); k.line([[x - 9, y + 8], [x + 10, y + 8]], c, 1, 1); },
    key: (k, x, y, c) => { k.ellLine(x - 4, y, 4.5, 4.5, c, 2, 1); k.line([[x, y], [x + 9, y]], c, 2, 1); k.line([[x + 5, y], [x + 5, y + 4]], c, 2, 1); k.line([[x + 8.5, y], [x + 8.5, y + 3]], c, 2, 1); }
  };

  /* ---------- placeholder rail ---------- */
  def('rail', 340, 150, (k, t) => {
    const o = k.W / 2 - 170; k.sky('violet', .07, 34, t, 100); k.floor(134, 'violet', .24);
    for (const x of [14, 316]) { girder(k, o + x, 26, 10, 100); plate(k, o + x - 6, 124, 22, 10, 6, 'steel', .85); }
    plate(k, o + 8, 8, 318, 22, 12, 'steel', .92);
    k.rect(o + 46, 12, 244, 14, 'black', .92); k.frame(o + 46, 12, 244, 14, 'white', .55, .7);
    const msg = 'VG_ [EMAIL_1]  [PHONE_1]  [CARD_1]  [SECRET_1]  [WALLET_1]  '; const shift = (t * 9 | 0) % msg.length;
    k.text((msg + msg).slice(shift, shift + 44), o + 168, 15, 'orange', 1.15, 1, 'center');
    k.leds(o + 16, 16, 5, 5, t); k.leds(o + 296, 16, 5, 5, t + 3);
    girder(k, o + 24, 42, 292, 7);
    const active = (t * 1.7 | 0) % 6;
    [['@', 'EMAIL'], ['+1', 'PHONE'], ['4242', 'CARD'], ['sk-', 'SECRET'], ['0x', 'WALLET'], ['bc1', 'WALLET']].forEach(([s, n], i) => {
      const x = o + 34 + i * 47, y = 58 + bob(t, i * .9, 2.2), on = i === active;
      k.rect(x + 12, 47, 8, 5, 'steel', .9); k.line([[x + 16, 50], [x + 16, y]], 'white', .8, .7); k.ellLine(x + 16, y - 1, 2.6, 2.6, 'white', .9, .9);
      if (on) k.glow(x + 18, y + 18, 34, 'orange', .3);
      plate(k, x, y, 33, 37, 9, 'teal', on ? 1.3 : .76); k.rect(x + 4, y + 5, 25, 17, 'black', .82); k.frame(x + 4, y + 5, 25, 17, on ? 'orange' : 'teal', .9, .7);
      k.text(on ? '[**]' : s, x + 16.5, y + 9.5, on ? 'orange' : 'white', 1.15, 1, 'center'); k.text(n, x + 16.5, y + 27, 'white', .86, on ? 1 : .6, 'center');
    });
    const hub = o + 170;
    cable(k, [o + 62, 98], [o + 70, 126], [hub - 90, 118], [hub - 46, 118], 'pink', t, 1); cable(k, [o + 282, 98], [o + 274, 126], [hub + 90, 118], [hub + 46, 118], 'pink', t + .5, 1);
    k.cylV(hub, 98, 5, 10, 'steel'); k.glow(hub, 120, 64, 'pink', .22); plate(k, hub - 46, 106, 86, 31, 14, 'pink', .92);
    k.mark(hub - 38, 112, 1.25, 'white'); k.text('ONE TABLE', hub + 12, 113, 'white', 1.05, 1, 'center'); k.vent(hub - 12, 124, 46, 3, 'pink'); k.leds(hub - 12, 133, 9, 5, t);
    motes(k, t, 26, 'orange', o + 20, 40, 300, 96);
  });

  /* ---------- identity scanner ---------- */
  def('scanner', 250, 150, (k, t) => {
    const o = k.W / 2 - 125; k.sky('violet', .08, 22, t, 60); k.floor(130, 'violet', .26);
    girder(k, o + 112, 0, 16, 16); plate(k, o + 98, 12, 44, 15, 10, 'steel'); k.cylV(o + 124, 28, 7, 10, 'steel', .85); k.glow(o + 124, 40, 16, 'orange', .55); k.dot(o + 124, 40, 3, 'white');
    /* tilted glass table */
    const top = [[o + 20, 112], [o + 58, 46], [o + 232, 46], [o + 206, 112]];
    k.poly(top.map(([x, y]) => [x, y + 7]), k.col('violet', .28)); k.glass(top, 'violet', .3, 1, .5, 1.1); k.line([[o + 20, 119], [o + 206, 119]], 'violet', 1, .9); k.line([[o + 206, 119], [o + 232, 53]], 'violet', .8, .55);
    for (let i = 1; i < 8; i++) { const u = i / 8; k.line([[o + 20 + 186 * u, 112], [o + 58 + 174 * u, 46]], 'violet', .5, .3); }
    const u = (t * .24) % 1.25, sx = o + 30 + u * 190;
    [['veilgecko@example.com', '[EMAIL_1]'], ['+1 415 555 0136', '[PHONE_1]'], ['4242 4242 4242 4242', '[CARD_1]'], ['sk-sample1234', '[SECRET_1]']].forEach(([raw, done], i) => {
      const y = 56 + i * 14, x = o + 74 - i * 8, w = 112, veiled = sx > x + 56;
      k.rect(x, y - 1, w, 11, 'black', .86); k.frame(x, y - 1, w, 11, veiled ? 'orange' : 'pink', .85, .6);
      k.rect(x + 2, y + 1, 6, 6, veiled ? 'orange' : 'pink', 1); k.text(veiled ? done : raw, x + 12, y + 1, veiled ? 'orange' : 'white', .95);
    });
    const a = [sx + 22, 38], b = [sx - 14, 118];
    k.poly([[o + 124, 40], a, [a[0] - 5, a[1]]], k.col('orange', 1, .2)); k.line([a, b], 'orange', 4, .28); k.line([a, b], 'white', 1.5, 1); k.glow(sx + 4, 78, 30, 'orange', .3);
    for (let i = 0; i < 14; i++) { const v = k.hash(i + (t * 9 | 0) * 3); k.rect(a[0] + (b[0] - a[0]) * v + k.hash(i) * 9 - 4, a[1] + (b[1] - a[1]) * v, 1.4, 1.4, 'white', .9); }
    for (const [x, sd] of [[8, 1], [242, -1]]) { k.ring(o + x, 82, 5, 3, 'violet'); cable(k, [o + x + sd * 6, 82], [o + x + sd * 18, 82], [o + x + sd * 20, 90], [o + x + sd * 28, 90], 'violet', t, 1); }
    plate(k, o + 40, 122, 60, 9, 8, 'steel', .6); k.leds(o + 46, 125, 10, 5, t); plate(k, o + 150, 122, 46, 9, 8, 'steel', .6); k.text('SCAN', o + 173, 123.5, 'white', .85, .9, 'center');
  });

  /* ---------- vault: the second guard ---------- */
  def('safe', 200, 108, (k, t) => {
    const X = k.W / 2; k.sky('teal', .07, 14, t); k.floor(96, 'teal', .22);
    for (const sd of [-1, 1]) { const x = X + sd * 76 - 12; plate(k, x, 12, 24, 84, 8, 'steel', .55); for (let y = 20; y < 86; y += 9) { k.vent(x + 5, y, 14, 1, 'steel'); k.rect(x + (sd > 0 ? 4 : 18), y + 4, 2, 2, k.hash(y * sd + (t * 2 | 0)) > .5 ? 'orange' : 'dark'); }
      cable(k, [x + (sd > 0 ? 0 : 24), 40], [X + sd * 56, 36], [X + sd * 58, 54], [X + sd * 50, 54], 'teal', t + sd, 1); }
    k.glow(X, 54, 68, 'teal', .2); k.ring(X, 54, 44, 9, 'teal'); k.ell(X, 54, 39, 39, k.grad(X - 39, 15, X + 39, 93, 'teal', .5, .18));
    k.speck([...Array(40)].map((_, i) => [X + Math.cos(i / 40 * TAU) * 39, 54 + Math.sin(i / 40 * TAU) * 39]), 'teal', .35);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; k.bolt(X + Math.cos(a) * 44, 54 + Math.sin(a) * 44, 'white', 1.7); }
    k.ellLine(X, 54, 31, 31, 'white', .7, .45); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU + t * .25; k.line([[X + Math.cos(a) * 31, 54 + Math.sin(a) * 31], [X + Math.cos(a) * (i % 4 ? 28.5 : 26.5), 54 + Math.sin(a) * (i % 4 ? 28.5 : 26.5)]], 'white', .6, .75); }
    const cyc = (t * .2) % 1, turn = ease(cyc * 2) * 4 - ease(cyc * 2 - 1) * 4;
    k.ring(X, 54, 15, 3.4, 'steel'); for (let i = 0; i < 6; i++) { const a = turn + i / 6 * TAU, x = X + Math.cos(a) * 24, y = 54 + Math.sin(a) * 24; k.line([[X, 54], [x, y]], 'black', 4.4, .8); k.line([[X, 54], [x, y]], 'steel', 2.6, 1); k.ball(x, y, 3.4, 'white', .95); }
    k.ball(X, 54, 7, 'steel'); k.dot(X, 54, 2.4, cyc > .5 ? 'orange' : 'pink');
    plate(k, X - 26, 96, 52, 11, 5, 'dark', 1.3); k.text('422 REFUSED', X, 98, 'orange', .86, (t * 2 | 0) % 2 ? 1 : .65, 'center');
  });

  /* ---------- laptop: the chat lives in the tab ---------- */
  def('laptop', 200, 108, (k, t) => {
    const o = k.W / 2 - 100; k.sky('pink', .07, 18, t, 70); k.floor(98, 'pink', .22);
    k.shadow(o + 86, 98, 80, 8, 'pink', .22);
    k.box(o + 36, 6, 100, 66, 5, 'pink', .92); screen(k, o + 41, 11, 90, 56, 'pink');
    k.rect(o + 41, 11, 90, 8, 'pink', .35); for (let i = 0; i < 3; i++) k.dot(o + 46 + i * 6, 15, 1.7, ['pink', 'orange', 'blue'][i]); k.text('this tab only', o + 128, 12, 'white', .86, .9, 'right');
    const n = (t * 1.1 | 0) % 6;
    [[0, 'you', 52], [1, 'ai', 62], [0, 'you', 40], [1, 'ai', 56]].forEach(([side, who, w], i) => { if (i > n) return; const x = o + (side ? 46 : 126 - w), y = 23 + i * 11; k.rect(x, y, w, 9, side ? 'orange' : 'pink', .2); k.frame(x, y, w, 9, side ? 'orange' : 'pink', .95, .6); for (let px = x + 4, j = 0; px < x + w - 8; j++) { const len = Math.min(3 + (k.hash(i * 31 + j) * 10 | 0), x + w - 5 - px); k.rect(px, y + 3.5, len, 2, side ? 'orange' : 'white', .95); px += len + 3; } });
    if (n >= 4) k.rect(o + 46, 62, (t * 3 | 0) % 2 ? 4 : 1.5, 2.4, 'white');
    k.poly([[o + 18, 94], [o + 37, 72], [o + 138, 72], [o + 152, 94]], k.grad(0, 72, 0, 96, 'pink', .55, .95)); k.line([[o + 18, 94], [o + 152, 94]], 'pink', 1.2, 1); k.poly([[o + 18, 94], [o + 152, 94], [o + 149, 99], [o + 21, 99]], k.col('pink', .3));
    for (let r = 0; r < 4; r++) for (let c = 0; c < 15; c++) { const x = o + 40 - r * 4.4 + c * (6.4 + r * .52), y = 74 + r * 3.9; k.rect(x, y, 4.4 + r * .3, 2.5, k.hash(r * 31 + c + (t * 5 | 0)) > .93 ? 'white' : 'black', k.hash(r * 31 + c + (t * 5 | 0)) > .93 ? 1 : .78); }
    k.rect(o + 70, 90, 30, 3, 'black', .7);
    plate(k, o + 164, 66, 28, 28, 10, 'violet', .95); k.vent(o + 169, 72, 18, 3, 'violet'); k.leds(o + 169, 85, 4, 5, t); cable(k, [o + 150, 92], [o + 158, 100], [o + 166, 102], [o + 170, 95], 'steel', t, 1);
    plate(k, o + 6, 74, 18, 22, 6, 'steel', .6); k.ring(o + 15, 85, 5, 2.4, 'pink');
  });

  /* ---------- code and endpoints ---------- */
  def('code', 200, 108, (k, t) => {
    const o = k.W / 2 - 100; k.sky('violet', .08, 20, t, 70); k.floor(98, 'teal', .2);
    const stroke = pts => { k.line(pts.map(([x, y]) => [x + 3, y + 3]), 'violet', 7.5, .3); k.line(pts, 'violet', 7.5, .85); k.line(pts, 'black', 4.4, .45); k.line(pts, 'violet', 2.4, 1, 1.4); };
    stroke([[o + 40, 14], [o + 16, 36], [o + 40, 58]]); stroke([[o + 62, 10], [o + 48, 62]]); stroke([[o + 70, 14], [o + 94, 36], [o + 70, 58]]);
    cable(k, [o + 96, 38], [o + 118, 40], [o + 112, 62], [o + 138, 52], 'violet', t, 2);
    plate(k, o + 136, 36, 34, 34, 13, 'teal'); k.ring(o + 153, 53, 8, 3, 'teal'); k.dot(o + 153, 53, 3, (t * 2 | 0) % 2 ? 'orange' : 'white');
    k.rect(o + 108, 8, 86, 18, 'black', .9); k.frame(o + 108, 8, 86, 18, 'violet', .9, .7); const msg = 'POST /api/ask'; k.text(msg.slice(0, 1 + (t * 9 | 0) % (msg.length + 8)), o + 113, 14, 'white', 1.05);
    ['/ask', '/tier', '/stats'].forEach((s, i) => { const on = (t * 1.2 | 0) % 3 === i, x = o + 14 + i * 62; if (on) k.glow(x + 25, 86, 30, 'orange', .3); plate(k, x, 78, 48, 17, 8, 'teal', on ? 1.18 : .62); k.rect(x + 5, 82, 38, 9, 'black', .8); k.text(s, x + 24, 83, on ? 'orange' : 'white', 1, 1, 'center'); k.line([[x + 24, 78], [x + 24, 72]], 'steel', .8, .7); });
    k.line([[o + 38, 72], [o + 162, 72]], 'steel', .8, .6); motes(k, t, 18, 'violet', o + 10, 10, 180, 80);
  });

  /* ---------- the daily meter ---------- */
  def('piston', 300, 120, (k, t) => {
    const o = k.W / 2 - 150, fill = .08 + .84 * ((t * .075) % 1); k.sky('violet', .07, 24, t, 70); k.floor(94, 'steel', .24);
    for (const x of [52, 216]) { plate(k, o + x, 74, 20, 22, 8, 'steel', .6); }
    k.cylH(o + 18, 54, 30, 25, 'steel', .9); k.cylH(o + 30, 54, 8, 28, 'steel', .75);
    k.cylH(o + 48, 54, 176, 21, 'violet', .36); k.cylH(o + 50, 54, 172 * fill, 18, 'violet', 1.05);
    for (let x = 56; x < 222; x += 12) k.ellLine(o + x, 54, 7, 21, 'white', .6, .2, -1.2, 1.2);
    for (let i = 0; i < 20; i++) { const u = (k.hash(i) + t * .12) % 1; if (u < fill) k.rect(o + 52 + u * 168, 42 + k.hash(i + 5) * 24 + Math.sin(t * 3 + i) * 1.5, 1.6, 1.6, 'white', .75); }
    const head = o + 50 + 172 * fill; k.cylH(head, 54, 8, 20, 'orange'); k.glow(head + 4, 54, 26, 'orange', .35);
    k.line([[o + 62, 36], [o + 214, 36]], 'white', 1.1, .6);
    [[5 / 150, '5'], [40 / 150, '40'], [1, '150']].forEach(([u, s]) => { const x = o + 50 + 172 * u * .98; k.line([[x, 76], [x, 82]], 'white', .8, .9); k.text(s, x, 84, fill >= u * .96 ? 'orange' : 'white', .95, 1, 'center'); });
    plate(k, o + 228, 30, 24, 48, 12, 'steel'); k.cylH(o + 260, 54, 10, 12, 'steel', .85); for (let i = 0; i < 5; i++) plate(k, o + 274, 34 + i * 9.4, 17, 6, 8, 'steel', .78);
    const shown = Math.max(1, Math.round(150 * fill)); k.rect(o + 108, 6, 84, 17, 'black', .9); k.frame(o + 108, 6, 84, 17, 'orange', .9, .8); k.text(shown + ' / 150', o + 150, 10, 'orange', 1.35, 1, 'center');
    cable(k, [o + 150, 23], [o + 150, 30], [o + 150, 28], [o + 150, 33], 'steel', t, 1); k.leds(o + 22, 84, 5, 5, t);
  });

  /* ---------- sign-in machine ---------- */
  def('machine', 300, 120, (k, t) => {
    const o = k.W / 2 - 150; k.sky('blue', .07, 24, t, 70); k.floor(100, 'blue', .24);
    for (const x of [36, 62]) { k.cylV(o + x, 18, 10, 26, 'blue', .85); k.cylV(o + x, 14, 5, 6, 'steel'); for (let i = 0; i < 4; i++) { const u = (t * .35 + i / 4 + x) % 1; k.ellLine(o + x + Math.sin(u * 7) * 3, 12 - u * 12, 2 + u * 4, 1.4 + u * 2.4, 'white', .7, .5 * (1 - u)); } }
    plate(k, o + 16, 46, 76, 52, 16, 'blue', .86); screen(k, o + 24, 54, 60, 22, 'blue'); k.text('0x8ba1…A72', o + 54, 58, 'white', .95, 1, 'center'); k.text((t % 6) > 3 ? 'SIGNED' : 'SIGN?', o + 54, 67, (t % 6) > 3 ? 'orange' : 'white', .95, 1, 'center'); k.vent(o + 24, 83, 40, 3, 'blue'); k.leds(o + 70, 86, 3, 5, t);
    k.line([[o + 92, 88], [o + 214, 88]], 'black', 8, .9); k.line([[o + 92, 88], [o + 214, 88]], 'steel', 3, .9);
    for (let i = 0; i < 3; i++) { const x = o + 100 + i * 37, on = (t * 1.5 | 0) % 3 === i; plate(k, x, 50, 31, 40, 12, 'blue', on ? .86 : .56); k.ring(x + 15.5, 70, 10.5, 3.4, on ? 'orange' : 'blue'); for (let b = 0; b < 5; b++) { const a = t * (on ? 5 : 1.4) * (i % 2 ? -1 : 1) + b / 5 * TAU; k.poly([[x + 15.5, 70], [x + 15.5 + Math.cos(a) * 8, 70 + Math.sin(a) * 8], [x + 15.5 + Math.cos(a + .7) * 8, 70 + Math.sin(a + .7) * 8]], k.col(on ? 'orange' : 'blue', 1, .6)); } k.dot(x + 15.5, 70, 2.4, 'white'); k.text(['MSG', 'SIG', 'OK'][i], x + 15.5, 53, 'white', .86, on ? 1 : .6, 'center'); }
    plate(k, o + 220, 28, 58, 70, 18, 'blue'); for (let r = 0; r < 7; r++) { const y = 36 + r * 7.4; k.rect(o + 227, y, 44, 4.4, 'black', .85); k.rect(o + 228, y + 1, (r === (t * 3 | 0) % 7 ? 42 : 12 + k.hash(r) * 22), 2.4, r === (t * 3 | 0) % 7 ? 'orange' : 'white', .9); } k.leds(o + 228, 90, 9, 5, t);
    cable(k, [o + 50, 98], [o + 90, 118], [o + 200, 116], [o + 244, 100], 'blue', t, 3);
  });

  /* ---------- holder portal ---------- */
  def('portal', 300, 235, (k, t) => {
    const X = k.W / 2, Y = 88; k.sky('blue', .08, 60, t, 170);
    for (const sd of [-1, 1]) { const x = X + sd * 132; k.glow(x, 62, 54, 'blue', .16); k.ring(x, 62, 44, 11, 'blue', .55); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU - t * .4 * sd; k.bolt(x + Math.cos(a) * 44, 62 + Math.sin(a) * 44, 'blue', 1.6); } k.ring(x, 62, 27, 4, 'blue', .42); k.ell(x, 62, 21, 21, k.col('black', 1, .9)); k.mark(x - 12, 50, 1.6, 'pink', .55 + .3 * Math.sin(t * 2 + sd));
      cable(k, [x - sd * 40, 84], [x - sd * 56, 112], [X + sd * 90, 96], [X + sd * 70, 104], 'blue', t + sd, 2); }
    girder(k, X - 9, 0, 18, 12); plate(k, X - 18, 8, 36, 10, 8, 'steel');
    k.glow(X, Y, 118, 'blue', .22); k.ring(X, Y, 72, 15, 'blue');
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; k.line([[X + Math.cos(a) * 66, Y + Math.sin(a) * 66], [X + Math.cos(a) * (i % 5 ? 69 : 72), Y + Math.sin(a) * (i % 5 ? 69 : 72)]], 'white', .6, .7); }
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + t * .22; k.ball(X + Math.cos(a) * 74, Y + Math.sin(a) * 74, 2.7, i % 3 ? 'blue' : 'white', 1.15); }
    k.ring(X, Y, 54, 7, 'blue', .75); for (let i = 0; i < 3; i++) { const a = -t * .9 + i * TAU / 3; k.arc(X, Y, 54, a, a + .9, 'white', 2.2, .9); }
    k.ring(X, Y, 42, 5, 'blue', .6); k.ell(X, Y, 39, 39, k.col('black', 1, .94));
    for (let i = 0; i < 10; i++) { const u = (t * .22 + i / 10) % 1; k.ellLine(X, Y, 39 * u, 39 * u, 'blue', .8, .55 * (1 - u)); }
    for (let i = 0; i < 4; i++) { const a = t * (i % 2 ? 1.4 : -1.4) + i * 1.6; k.arc(X, Y, 34 - i * 1.5, a, a + .75, 'orange', 1.4, .85); }
    k.glow(X, Y, 30, 'pink', .35); k.mark(X - 23, Y - 23, 3.1, 'pink', .8 + .2 * Math.sin(t * 2));
    const arc = []; for (let x = -128; x <= 128; x += 6) arc.push([X + x, 158 + Math.cos(x / 128 * 1.57) * 16]); k.line(arc, 'black', 5, .9); k.line(arc, 'steel', 1.8, .95);
    arc.forEach((q, i) => { if (i % 3 === 0) { const on = (i + (t * 9 | 0)) % 9 === 0; k.rect(q[0] - 1.5, q[1] - 1.5, 3, 3, on ? 'orange' : 'white', on ? 1 : .55); if (on) k.glow(q[0], q[1], 8, 'orange', .5); } });
    k.floor(206, 'teal', .3);
    const names = ['chat', 'shield', 'check', 'chart'], lit = (t * 1.1 | 0) % 4;
    names.forEach((n, i) => { const x = X - 122 + i * 66, y = 190 + bob(t, i, 1.4); k.shadow(x + 22, 227, 28, 5, 'teal', .35); if (lit === i) { k.glow(x + 24, y + 12, 44, 'orange', .28); k.line([[x + 24, y - 4], [X, Y + 44]], 'orange', .8, .35); }
      cube(k, x, y, 40, 'teal', lit === i, (a, b, c) => ICON[n](k, a, b, c)); });
    motes(k, t, 40, 'blue', X - 140, 20, 280, 200);
  });

  /* ---------- the identity gate ---------- */
  def('gate', 600, 230, (k, t) => {
    const X = k.W / 2, step = window.VG_STEP || 0, cy = 108; k.sky('blue', .07, 120, t, 150); k.floor(184, 'blue', .22);
    for (const y of [cy - 38, cy + 46]) { k.line([[X - 300, y], [X + 300, y]], 'steel', .8, .22); for (let x = -290; x < 300; x += 36) k.bolt(X + x, y, 'steel', .9); }
    /* you: laptop with the real text */
    const l = X - 268; k.shadow(l + 56, 186, 72, 8, 'pink', .25); k.box(l + 8, 70, 96, 66, 5, 'pink'); screen(k, l + 13, 75, 86, 56, 'pink'); k.text('you', l + 18, 79, 'white', .9);
    const tiny = k.g.getTransform().a < .75;               /* phones: bars instead of unreadable lines */
    if (tiny) for (let i = 0; i < 4; i++) k.rect(l + 18, 91 + i * 10, [74, 66, 58, 48][i], 4, 'pink', .95);
    else ['veilgecko', '@example.com', '+1 415 555 0136', '4242 4242 4242 4242', '0x8ba1…A72'].forEach((s, i) => k.text(s, l + 18, 89 + i * 8.4, (step === 3 && (t * 3 | 0) % 4 === Math.max(0, i - 1)) ? 'orange' : 'pink', .95));   /* the address takes two lines so it stays inside the screen */
    k.poly([[l - 6, 158], [l + 10, 136], [l + 108, 136], [l + 122, 158]], k.grad(0, 136, 0, 160, 'pink', .55, .92)); k.line([[l - 6, 158], [l + 122, 158]], 'pink', 1.2, 1); k.rect(l - 6, 159, 128, 4, 'pink', .35);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 15; c++) k.rect(l + 13 - r * 4 + c * (6.2 + r * .5), 139 + r * 4, 4.4, 2.5, 'black', .75);
    /* the gate: a machined iris */
    k.glow(X, cy, 150, 'blue', .22); plate(k, X - 78, 176, 156, 12, 14, 'steel', .6);
    for (const sd of [-1, 1]) { plate(k, X + sd * 82 - 9, 122, 18, 58, 8, 'steel', .6); k.vent(X + sd * 82 - 5, 132, 10, 6, 'steel', 5); }
    k.ring(X, cy, 84, 18, 'blue', .85); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; k.bolt(X + Math.cos(a) * 84, cy + Math.sin(a) * 84, 'white', 1.7); }
    for (let i = 0; i < 72; i++) { const a = i / 72 * TAU + t * .12; k.line([[X + Math.cos(a) * 71, cy + Math.sin(a) * 71], [X + Math.cos(a) * (i % 6 ? 74 : 77), cy + Math.sin(a) * (i % 6 ? 74 : 77)]], 'white', .6, .7); }
    k.ring(X, cy, 64, 8, 'blue'); const spin = t * (step === 1 ? 1.8 : .35), open = 12 + (step === 1 || step === 2 ? 10 : 0) + Math.sin(t * 2) * 2;
    k.ell(X, cy, 58, 58, k.col('black', 1, .9));
    for (let i = 0; i < 10; i++) { const a = spin + i / 10 * TAU, blade = [[X + Math.cos(a) * open, cy + Math.sin(a) * open], [X + Math.cos(a + .18) * 58, cy + Math.sin(a + .18) * 58], [X + Math.cos(a + .92) * 58, cy + Math.sin(a + .92) * 58], [X + Math.cos(a + .72) * (open + 3), cy + Math.sin(a + .72) * (open + 3)]]; k.poly(blade, k.col('blue', 1, .16 + (i % 2) * .16)); k.line(blade.concat([blade[0]]), 'blue', .8, .8); }
    k.glow(X, cy, open + 14, 'orange', .4); k.ellLine(X, cy, open, open, 'orange', 1.4, .95);
    plate(k, X - 28, 160, 56, 22, 9, 'dark', 1.35); k.mark(X - 22, 163, 1.05, 'white'); k.text('SHIELD', X + 9, 167, 'white', .95, 1, 'center');
    for (const [dx, dy, sd] of [[-112, -54, 1], [112, -54, -1]]) { k.ring(X + dx, cy + dy, 13, 5, 'blue'); k.dot(X + dx, cy + dy, 4, (t * 2 | 0) % 2 ? 'orange' : 'white'); cable(k, [X + dx + sd * 14, cy + dy], [X + dx + sd * 36, cy + dy - 8], [X + sd * -66, cy - 66], [X + sd * -58, cy - 58], 'blue', t + sd, 1); }
    /* the model host: a server tower */
    const r = X + 170; k.shadow(r + 46, 186, 70, 8, 'teal', .25); plate(k, r, 56, 86, 126, 28, 'teal', .76);
    for (let i = 0; i < 9; i++) { const y = 66 + i * 12.4; k.rect(r + 8, y, 70, 9, 'black', .88); k.frame(r + 8, y, 70, 9, 'teal', .65, .6); k.vent(r + 12, y + 2, 22, 2, 'teal'); for (let n = 0; n < 7; n++) k.rect(r + 40 + n * 5, y + 3, 2.8, 3, k.hash(n + i * 9 + (t * 3 | 0) * (i + 1)) > .52 ? 'orange' : 'teal', .95); }
    k.text('AI model', r + 43, 44, 'white', .95, .95, 'center');
    /* the packet: raw before the gate, veiled after it */
    const order = [[.02, .34], [.4, .58], [.66, .98], [.98, .02]][step], u = (t * .34) % 1, pos = order[0] + (order[1] - order[0]) * u, px = X - 150 + pos * 310, back = step === 3;
    for (let x = -150; x < 162; x += 8) k.rect(X + x + ((t * 18 * (back ? -1 : 1)) % 8), cy, 3.5, 1.2, 'white', .38);
    const veiled = px > X + 4, name = back ? 'veilg…' : veiled ? '[EMAIL_1]' : 'veilg…', c = back ? 'orange' : veiled ? 'orange' : 'pink', by = cy - 9;
    k.glow(px, cy, 32, c, .5); plate(k, px - 24, by, 46, 17, 7, c, 1.05); k.rect(px - 21, by + 3, 40, 11, 'black', .86); k.text(name, px - 1, by + 4.5, 'white', .9, 1, 'center');
    for (let i = 1; i < 7; i++) k.rect(px + (back ? 1 : -1) * (24 + i * 6), cy - 1 + Math.sin(t * 9 + i) * 3, 2.6, 2.6, c, .6 * (1 - i / 7));
    motes(k, t, 40, 'blue', X - 120, 20, 240, 160);
  });

  /* ---------- gallery ---------- */
  def('racks', 380, 230, (k, t) => {
    const X = k.W / 2, vy = 96; k.sky('teal', .06, 0, t); k.glow(X, vy, 120, 'teal', .24);
    const px = (side, z, u) => X + side * (34 + 168 * (1 / z)) * 1 + side * u, py = (z, h) => vy + h / z;
    for (let i = 8; i >= 0; i--) {
      const z0 = 1 + i * .42, z1 = z0 + .34;
      for (const sd of [-1, 1]) {
        const a = [px(sd, z0, 0), py(z0, -118)], b = [px(sd, z1, 0), py(z1, -118)], c = [px(sd, z1, 0), py(z1, 104)], d = [px(sd, z0, 0), py(z0, 104)], shade = 1 - i * .075;
        k.poly([a, b, c, d], k.col('teal', .16 + .1 * shade, 1)); k.line([a, b, c, d, a], 'teal', .8, .35 + .6 * shade);
        k.poly([a, [a[0] + sd * 52 / z0, a[1]], [d[0] + sd * 52 / z0, d[1]], d], k.col('teal', .1, 1)); k.line([a, [a[0] + sd * 52 / z0, a[1]], [d[0] + sd * 52 / z0, d[1]], d], 'teal', .7, .55 * shade);
        const rows = 15;
        for (let r = 1; r < rows; r++) { const v = r / rows, y0 = a[1] + (d[1] - a[1]) * v, y1 = b[1] + (c[1] - b[1]) * v; k.line([[a[0], y0], [b[0], y1]], 'teal', .6, .5 * shade);
          for (let n = 0; n < 4; n++) { const w = (n + .5) / 4.6, on = k.hash(i * 97 + r * 13 + n + sd + (t * 2.6 | 0) * ((r + n) % 5 === 0 ? 1 : 0)) > .66; if (on) k.rect(a[0] + (b[0] - a[0]) * w, y0 + (y1 - y0) * w + 2 / z0, Math.max(1, 3.4 / z0), Math.max(1, 2.4 / z0), (r * 3 + n) % 7 === 0 ? 'orange' : 'teal', .55 + .45 * shade); } }
      }
      k.line([[px(-1, z0, 0), py(z0, -118)], [px(1, z0, 0), py(z0, -118)]], 'teal', .6, .2 * (1 - i * .08));
      k.rect(X - 18 / z0, py(z0, -116), 36 / z0, 1.6, 'white', .75 - i * .07);
    }
    for (let i = -9; i <= 9; i++) k.line([[X + i * 4.4, vy + 30], [X + i * 46, 230]], 'teal', .6, .35);
    for (let i = 0; i < 9; i++) { const u = ((i + (t * .7) % 1) / 9), y = vy + 30 + u * u * 106; k.line([[X - 40 - u * 200, y], [X + 40 + u * 200, y]], 'teal', .7, .2 + u * .45); }
    plate(k, X - 17, vy - 34, 34, 64, 5, 'white', .72); for (let i = 0; i < 6; i++) { k.rect(X - 11, vy - 27 + i * 9, 22, 5, 'black', .8); k.rect(X - 9, vy - 25.5 + i * 9, 3 + k.hash(i + (t * 3 | 0)) * 16, 2, 'orange', 1); }
    k.glow(X, vy, 40, 'white', .3);
    const kx = X - 70, ky = 150 + bob(t, 0, 3); k.glow(kx + 30, ky + 9, 38, 'orange', .3); plate(k, kx, ky, 140, 19, 6, 'dark', 1.3); ICON.key(k, kx + 15, ky + 9.5, 'orange'); k.text((t % 5) > 2.5 ? '[SECRET_1]' : 'sk-sample1234…', kx + 82, ky + 6, (t % 5) > 2.5 ? 'orange' : 'white', 1.1, 1, 'center');
    motes(k, t, 46, 'teal', X - 120, 20, 240, 180);
  });

  def('mail', 240, 128, (k, t) => {
    const X = k.W / 2; k.sky('violet', .08, 60, t, 66); const horizon = 92;
    k.glow(X - 84, 24, 26, 'white', .3); k.ell(X - 84, 24, 10, 10, k.col('white')); k.ell(X - 79.5, 21, 9.4, 9.4, k.col('black'));
    const beam = Math.sin(t * .7) * .5; for (const w of [26, 13]) k.poly([[X - 8, 33], [X + 140, 22 + beam * 44 - w / 2], [X + 140, 22 + beam * 44 + w / 2]], k.col('violet', 1, .13));
    /* rocks */
    const rock = [[X - 66, 104], [X - 48, 92], [X - 30, 96], [X - 18, 84], [X + 4, 88], [X + 18, 82], [X + 38, 94], [X + 62, 104]]; k.glass(rock, 'pink', .22, .8, .45); for (let i = 1; i < rock.length - 1; i += 2) k.line([rock[i], [rock[i][0] + 6, 104]], 'pink', .7, .5);
    /* tower with stripes, windows and a lamp room */
    const tower = [[X - 18, 86], [X - 10, 40], [X + 6, 40], [X + 14, 86]]; k.poly(tower, k.grad(X - 18, 0, X + 14, 0, 'pink', .95, .28)); k.line(tower.concat([tower[0]]), 'pink', 1, 1);
    for (let i = 0; i < 3; i++) { const y = 49 + i * 13, w = 10 + i * 2.4; k.rect(X - 2 - w, y, w * 2, 5, 'white', .6); } for (let i = 0; i < 3; i++) { k.rect(X - 4, 56 + i * 13, 4, 5, 'orange', k.hash(i + (t | 0)) > .35 ? 1 : .3); }
    k.rect(X - 16, 38, 28, 3, 'white', .85); for (let x = -15; x < 12; x += 4) k.line([[X + x, 38], [X + x, 34]], 'white', .6, .8);
    k.glass(k.quad(X - 10, 26, 16, 12), 'violet', .5, 1, .6); k.glow(X - 2, 32, 22, 'white', .55); k.dot(X - 2, 32, 3.4, 'white'); k.poly([[X - 13, 26], [X - 2, 16], [X + 9, 26]], k.col('pink', .8)); k.line([[X - 2, 16], [X - 2, 11]], 'white', .8, 1);
    for (let n = 0; n < 8; n++) { const pts = []; for (let x = -6; x <= k.W + 6; x += 4) pts.push([x, horizon + 12 + n * 4.6 + Math.sin(x * .07 + t * (1.2 + n * .12) + n * 2) * (1 + n * .22)]); k.line(pts, 'violet', .9, .75 - n * .07); }
    for (let y = horizon + 14; y < 126; y += 3) k.rect(X - 3 + Math.sin(y + t * 3) * 2.4 - (y - horizon) * .08, y, 6 + (y - horizon) * .14, 1, 'white', .55 - (y - horizon) * .012);
    const u = (t * .12) % 1, ex = X + 30 + u * 74, ey = 70 - Math.sin(u * 3.14) * 34; for (let i = 1; i < 6; i++) k.rect(ex - i * 6, ey + 8 + Math.sin(t * 6 + i) * 2, 3, 1.4, 'white', .5 - i * .08);
    k.glass(k.quad(ex, ey, 30, 19), 'white', .3, 1, .35); k.line([[ex, ey], [ex + 15, ey + 11], [ex + 30, ey]], 'violet', 1.4, 1); k.line([[ex, ey + 19], [ex + 11, ey + 8]], 'violet', .8, .9); k.line([[ex + 30, ey + 19], [ex + 19, ey + 8]], 'violet', .8, .9); k.dot(ex + 15, ey + 12, 3, 'pink');
  });

  def('disc', 240, 100, (k, t) => {
    const X = k.W / 2, Y = 56; k.sky('orange', .07, 22, t); k.floor(82, 'orange', .18);
    k.glow(X, Y, 96, 'orange', .18);
    k.ell(X, Y + 14, 86, 30, k.col('orange', .16)); k.ell(X, Y + 9, 86, 30, k.col('orange', .26)); for (let i = 0; i < 70; i++) { const a = i / 70 * TAU; if (Math.sin(a) > -.05) k.line([[X + Math.cos(a) * 86, Y + Math.sin(a) * 30], [X + Math.cos(a) * 86, Y + Math.sin(a) * 30 + 9]], 'orange', .7, .5); }
    k.ell(X, Y, 86, 30, k.col('orange', .34)); k.ellLine(X, Y, 86, 30, 'orange', 1.2, 1); k.ellLine(X, Y + 9, 86, 30, 'orange', .8, .7, 0, 3.14);
    for (let r = 76; r > 22; r -= 7) k.ellLine(X, Y, r, r * .35, 'orange', .9, r % 14 > 6 ? .95 : .5);
    for (let i = 0; i < 28; i++) { const a = i / 28 * TAU + t * .8; k.rect(X + Math.cos(a) * 80 - 1, Y + Math.sin(a) * 28 - 1, 2, 2, i % 4 ? 'orange' : 'white', .95); }
    for (let i = 0; i < 2; i++) { const a = t * 1.5 + i * 3.14; k.poly([[X, Y], [X + Math.cos(a) * 76, Y + Math.sin(a) * 26.5], [X + Math.cos(a + .28) * 76, Y + Math.sin(a + .28) * 26.5]], k.col('white', 1, .2)); }
    k.ell(X, Y, 22, 8, k.col('orange', 1.1)); k.cylV(X, Y - 17, 8, 17, 'orange'); const cy = Y - 33 + bob(t, 0, 3); k.glow(X, cy, 24, 'orange', .4); k.ring(X, cy, 11, 3.2, 'orange'); k.ell(X, cy, 9, 9, k.col('black', 1, .85)); k.text('$', X, cy - 5, 'white', 1.5, 1, 'center');
    k.cylV(X + 100, 26, 6, 40, 'steel', .8); k.line([[X + 100, 28], [X + 78, 36], [X + 52, 50]], 'black', 5, .9); k.line([[X + 100, 28], [X + 78, 36], [X + 52, 50]], 'steel', 2.4, 1); k.ball(X + 100, 26, 6.5, 'steel'); plate(k, X + 46, 47, 11, 7, 4, 'pink');
    plate(k, X - 112, 12, 62, 15, 5, 'dark', 1.3); k.text((t % 5) > 2.5 ? '[WALLET_1]' : '0x8ba1…A72', X - 81, 16, (t % 5) > 2.5 ? 'orange' : 'white', .95, 1, 'center');
  });

  /* ---------- the daily reset ---------- */
  def('hourglass', 300, 116, (k, t) => {
    const o = k.W / 2 - 150, p = (t * .06) % 1; k.sky('violet', .07, 26, t, 70); k.floor(104, 'violet', .24);
    for (const y of [8, 92]) { plate(k, o + 28, y, 76, 10, 14, 'violet'); }
    for (const x of [34, 97]) { k.cylV(o + x, 18, 3, 74, 'steel', .85); }
    const glass = (pts) => { k.poly(pts, k.col('violet', .5, .2)); k.line(pts.concat([pts[0]]), 'white', .8, .6); };
    glass([[o + 42, 20], [o + 90, 20], [o + 69, 56], [o + 63, 56]]); glass([[o + 63, 56], [o + 69, 56], [o + 90, 92], [o + 42, 92]]);
    const top = 26 + p * 27, inset = (top - 20) * .583; k.poly([[o + 42 + inset + 1, top], [o + 90 - inset - 1, top], [o + 67.5, 55], [o + 64.5, 55]], k.grad(0, top, 0, 55, 'pink', 1.1, .7));
    k.poly([[o + 45, 91], [o + 87, 91], [o + 66, 91 - 6 - p * 24]], k.grad(0, 65, 0, 91, 'pink', 1.15, .65));
    for (let y = 56; y < 86 - p * 22; y += 3.4) k.rect(o + 65 + Math.sin(y * 3 + t * 14), y + (t * 36) % 3.4, 2, 2, 'orange');
    for (let i = 0; i < 40; i++) { const u = k.hash(i), v = k.hash(i + 7); k.rect(o + 66 + (u - .5) * 36 * v, 89 - (1 - v) * (4 + p * 20), 1, 1, 'white', .7); }
    k.line([[o + 46, 24], [o + 60, 46]], 'white', 1.4, .5);
    girder(k, o + 134, 6, 140, 7);
    for (let i = 0; i < 4; i++) { const x = o + 150 + i * 36, y = 32 + (i % 2) * 18 + bob(t, i * 1.4, 4); k.line([[x, 13], [x, y]], 'white', .7, .65); k.ring(x, y + 12, 11.5, 5, 'blue'); k.ellLine(x, y + 12, 6, 6, 'white', .7, .6); const lit = (t * 1.3 | 0) % 4 === i; k.dot(x, y + 12, 3.8, lit ? 'orange' : 'blue'); if (lit) k.glow(x, y + 12, 18, 'orange', .45); }
    const s = 86400 - (Math.floor(Date.now() / 1000) % 86400), hms = [s / 3600, (s % 3600) / 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':');
    plate(k, o + 156, 84, 96, 20, 8, 'dark', 1.3); k.text('reset ' + hms, o + 204, 90, 'orange', 1.1, 1, 'center'); k.leds(o + 262, 92, 4, 5, t);
  });

  /* ---------- three steps ---------- */
  def('step1', 210, 90, (k, t) => {
    const o = k.W / 2 - 105; k.sky('blue', .08, 18, t, 60); k.floor(78, 'blue', .24);
    k.shadow(o + 110, 80, 76, 7, 'blue', .28); k.box(o + 52, 10, 112, 66, 12, 'blue', .8); screen(k, o + 58, 17, 100, 53, 'blue');
    k.rect(o + 58, 17, 100, 9, 'blue', .38); for (let i = 0; i < 3; i++) k.dot(o + 63 + i * 6, 21.5, 1.7, ['pink', 'orange', 'white'][i]); k.text('veilgecko /app', o + 154, 18, 'white', .84, .95, 'right');
    k.mark(o + 64, 32, 1.25, 'orange'); codeLines(k, o + 90, 33, 62, 3, t, 'white', 'orange', 6); k.rect(o + 64, 56, 66, 10, 'black', .8); k.frame(o + 64, 56, 66, 10, 'white', .6, .6); codeLines(k, o + 68, 60, 56, 1, t * 1.6, 'blue', 'white'); k.rect(o + 134, 56, 20, 10, 'orange', .95); k.text('GO', o + 144, 58, 'black', .9, 1, 'center');
    const mx = o + 140 + Math.sin(t * 1.3) * 8, my = 62 + Math.cos(t * 1.3) * 3; k.poly([[mx, my], [mx, my + 13], [mx + 3.5, my + 10], [mx + 6, my + 15], [mx + 8.4, my + 13.6], [mx + 6, my + 9], [mx + 10, my + 9]], k.col('white'));
    for (let i = 0; i < 4; i++) k.cylV(o + 26, 68 - i * 8 + (i === 3 ? bob(t, 0, 3) : 0), 15, 6, i % 2 ? 'orange' : 'lime', .9);
  });
  def('step2', 210, 90, (k, t) => {
    const o = k.W / 2 - 105; k.sky('teal', .08, 18, t, 60); k.floor(78, 'teal', .24);
    k.shadow(o + 104, 80, 82, 7, 'teal', .28); k.box(o + 30, 8, 140, 68, 11, 'steel', .62); screen(k, o + 36, 14, 128, 56, 'teal');
    const sx = o + 36 + ((t * 40) % 158) - 14;
    ['mail veilgecko@example.com', 'call +1 415 555 0136', 'card 4242 4242 4242 4242', 'key sk-sample1234'].forEach((s, i) => { const y = 20 + i * 12, done = sx > o + 96; k.rect(o + 41, y + 1, 5, 5, done ? 'orange' : 'pink'); k.text(done ? ['mail [EMAIL_1]', 'call [PHONE_1]', 'card [CARD_1]', 'key [SECRET_1]'][i] : s, o + 51, y, done ? 'orange' : 'white', .96); });
    if (sx > o + 36 && sx < o + 164) { k.rect(sx - 18, 14, 18, 56, 'orange', .16); k.rect(sx, 12, 2, 60, 'white'); k.glow(sx, 42, 26, 'orange', .35); }
    plate(k, o + 178, 40, 22, 36, 7, 'teal', .85); ICON.check(k, o + 189, 54, (sx > o + 120) ? 'orange' : 'white'); k.leds(o + 182, 68, 3, 5, t); cable(k, [o + 170, 60], [o + 176, 64], [o + 172, 58], [o + 178, 58], 'teal', t, 1);
  });
  def('step3', 210, 90, (k, t) => {
    const X = k.W / 2; k.sky('violet', .08, 22, t, 60); k.floor(78, 'violet', .24); k.glow(X, 40, 56, 'lime', .22);
    k.ring(X, 40, 31, 7, 'teal'); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + t * .5; k.rect(X + Math.cos(a) * 31 - 1, 40 + Math.sin(a) * 31 - 1, 2, 2, 'white', i % 3 ? .5 : 1); }
    k.ring(X, 40, 21, 2.6, 'teal', .6); k.ell(X, 40, 19, 19, k.col('black', 1, .9)); k.mark(X - 15, 25, 2, 'lime');
    const lane = (sd, c, label) => { const u = (t * .38 + (sd > 0 ? 0 : .5)) % 1, x = X + sd * (40 + (sd > 0 ? u : 1 - u) * 52), y = 40 + Math.sin(u * 3.14) * -9; for (let i = 0; i < 9; i++) k.rect(X + sd * (38 + i * 7), 40, 3, 1, 'white', .35); k.glow(x, y, 15, c, .45); plate(k, x - 13, y - 6, 24, 12, 4, c); k.text(label, x - 1, y - 3.5, 'black', .82, 1, 'center'); };
    lane(-1, 'orange', '[..]'); lane(1, 'pink', 'ok');
    for (let i = 0; i < 3; i++) { const a = t * 1.4 + i * 2.1; k.ball(X + Math.cos(a) * 45, 40 + Math.sin(a) * 20, 3.6, ['pink', 'orange', 'violet'][i]); }
  });

  def('blocks', 200, 100, (k, t) => {
    const o = k.W / 2 - 100; k.sky('violet', .09, 34, t); k.floor(88, 'violet', .22); k.glow(o + 100, 48, 76, 'violet', .18);
    [['[EMAIL_1]', 'violet', 20, 12], ['[PHONE_1]', 'violet', 106, 32], ['[CARD_1]', 'pink', 34, 52], ['[WALLET_1]', 'violet', 96, 70]].forEach(([s, c, x, y], i) => { const dy = bob(t, i * 1.7, 2.6), on = i === (t * .8 | 0) % 4; plate(k, o + x, y + dy, 76, 15, 9, c, on ? 1.2 : .7); k.rect(o + x + 5, y + dy + 3, 66, 9, 'black', .82); k.text(s, o + x + 38, y + dy + 4.4, on ? 'orange' : 'white', 1, 1, 'center'); });
  });

  /* ---------- footer: the wordmark over the hills ---------- */
  def('footer', 480, 115, (k, t) => {
    const X = k.W / 2; k.sky('violet', .05, 190, t, 74);
    [['violet', 74, 20, .55, 5], ['pink', 88, 14, .62, 11], ['lime', 100, 11, .7, 17]].forEach(([c, base, amp, a, seed], n) => { const top = []; for (let x = -4; x <= k.W + 4; x += 3) top.push([x, base - amp * Math.abs(Math.sin(x * .0155 + seed) + .4 * Math.sin(x * .047 + n)) - Math.sin(x * .19 + seed)]); k.poly(top.concat([[k.W + 4, k.H], [-4, k.H]]), k.grad(0, base - amp * 1.4, 0, k.H, c, .34, .02, a)); k.speck(top.concat([[k.W + 4, base + 12], [-4, base + 12]]), c, .16, false); k.line(top, c, 1, a + .2); });
    const BIG = { V: '10001 10001 10001 10001 10001 01010 00100', E: '11111 10000 10000 11110 10000 10000 11111', I: '11111 00100 00100 00100 00100 00100 11111', L: '10000 10000 10000 10000 10000 10000 11111', G: '01110 10001 10000 10111 10001 10001 01110', C: '01110 10001 10000 10000 10000 10001 01110', K: '10001 10010 10100 11000 10100 10010 10001', O: '01110 10001 10001 10001 10001 10001 01110' };
    k.g.save(); k.g.setTransform(1, 0, 0, 1, 0, 0); const word = 'VEILGECKO', span = word.length * 6 - 1, z = Math.max(2, Math.floor(k.g.canvas.width * .8 / span)), x0 = Math.round((k.g.canvas.width - span * z) / 2), y0 = Math.round(k.g.canvas.height * .54 - 3.5 * z), sweep = ((t * .22) % 1.4) * (span + 20) - 10;
    [...word].forEach((ch, n) => BIG[ch].split(' ').forEach((row, j) => [...row].forEach((bit, i) => { if (bit !== '1') return; const col = n * 6 + i, x = x0 + col * z, y = y0 + j * z, hot = Math.abs(col - sweep + j * .6) < 1.6;
      k.g.fillStyle = k.col('lime', .34); k.g.fillRect(x + 2, y + 2, z, z); k.g.fillStyle = hot ? k.col('white') : k.col('lime', 1.12 - j * .07); k.g.fillRect(x, y, z - 1, z - 1); k.g.fillStyle = k.col('white', 1, .45); k.g.fillRect(x, y, z - 1, 1); })));
    k.g.restore(); motes(k, t, 60, 'orange', X - 220, 6, 440, 100);
  });

  window.VG_SCENES = S;
  for (const c of document.querySelectorAll('canvas[data-scene]')) {
    const n = c.dataset.scene; if (!S[n]) continue;
    window.Vox.Pane(c, S[n], { w: size[n][0], h: size[n][1], every: n === 'footer' ? 66 : 55 });
  }
})();
