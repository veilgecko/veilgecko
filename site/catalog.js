/* The catalog pictures: drawn 1 unit = about 1 LED dot, with bright outlines, see-through fills and a dithered backdrop. */
(function () {
  const { Pane, col, hash } = window.Vox, TAU = Math.PI * 2;
  const texture = (k, c, a) => k.sky(c, a);
  /* a see-through shape with a bright edge and a dotted body */
  const glass = (k, pts, c, fill = .2, edge = .95, speck = .5) => k.glass(pts, c, fill, edge, speck);
  const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  /* 9x9 icons for the five kinds */
  const ICON = {
    mail: ['#########', '##.....##', '#.#...#.#', '#..#.#..#', '#...#...#', '#.......#', '#########'],
    phone: ['.##......', '####.....', '.##......', '.##......', '..##..##.', '...#####.', '......##.'],
    card: ['#########', '#########', '#.......#', '#.##....#', '#.##.##.#', '#.......#', '#########'],
    key: ['.###.....', '#...#....', '#...#####', '#...#.#.#', '.###..#..', '.........', '.........'],
    wallet: ['.######..', '#########', '#.......#', '#.....###', '#.....#.#', '#.....###', '#########']
  };
  const NAMES = Object.keys(ICON);
  const icon = (k, n, x, y, c, z = 1, a = 1) => ICON[n].forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '#') k.rect(x + i * z, y + j * z, z, z, c, a); }));
  function tile(k, x, y, rot, w, h, c, name, bright) {
    const g = k.g; g.save(); g.translate(x, y); g.rotate(rot);
    k.rect(-w / 2 - 1.5, -h / 2 - 1.5, w + 3, h + 3, [8, 3, 2], 1); glass(k, box(-w / 2, -h / 2, w, h), c, bright ? .26 : .07, 1, bright ? .62 : .2); if (bright) k.line(box(-w / 2 + 2, -h / 2 + 2, w - 4, h - 4).concat([[-w / 2 + 2, -h / 2 + 2]]), c, 1, .55);
    k.line([[-w / 2, -h / 2 + 5], [w / 2, -h / 2 + 5]], c, 1, .5);
    icon(k, name, -6.75, -4.5, bright ? 'white' : c, 1.5, 1);
    k.rect(-w / 2 + 4, h / 2 - 6, w - 8, 2, c, .6);
    g.restore();
  }
  const g0 = (k, a, f) => { k.g.save(); k.g.globalAlpha = a; f(); k.g.restore(); };
  const sprite = (k, x, y, c, a = .9) => k.mark(x, y, .75, c, a);

  /* the veiling machine: a canopy with the wordmark, a pile of raw tiles, and a claw */
  function machine(k, t) {
    const X = k.W / 2, o = X - 112; texture(k, 'steel', .09);
    for (let i = 0; i < 40; i++) k.rect(hash(i) * k.W | 0, hash(i + 5) * 90 | 0, 1, 1, 'white', .2 + .4 * Math.abs(Math.sin(t * 1.3 + i)));
    /* roof in perspective */
    glass(k, [[o + 14, 36], [o + 44, 8], [o + 226, 8], [o + 226, 36]], 'steel', .1, .7, .26);
    glass(k, box(o + 14, 36, 212, 10), 'white', .3, .95, .72);
    for (let x = 24; x < 224; x += 26) k.rect(o + x, 40, 2, 2, 'white', 1);
    k.mark(o + 52, 13, 1.35, 'white'); { const BIG = { V: '10001 10001 10001 10001 10001 01010 00100', E: '11111 10000 10000 11110 10000 10000 11111', I: '11111 00100 00100 00100 00100 00100 11111', L: '10000 10000 10000 10000 10000 10000 11111', G: '01110 10001 10000 10111 10001 10001 01110', C: '01110 10001 10000 10000 10000 10001 01110', K: '10001 10010 10100 11000 10100 10010 10001', O: '01110 10001 10001 10001 10001 10001 01110' }, z = 2.3;
      [...'VEILGECKO'].forEach((ch, n) => BIG[ch].split(' ').forEach((row, j) => [...row].forEach((bit, i) => { if (bit === '1') { k.rect(o + 82 + (n * 6 + i) * z + .8, 14 + j * z + .8, z, z, 'black', .7); k.rect(o + 82 + (n * 6 + i) * z, 14 + j * z, z * .94, z * .94, 'white', 1); } }))); }
    /* posts */
    for (const x of [24, 214]) { glass(k, box(o + x, 46, 7, 86), 'white', .18, .85, .6); glass(k, box(o + x - 2, 46, 11, 6), 'white', .35, 1, .7); }
    k.line([[o + 46, 46], [o + 46, 128]], 'steel', 2, .35);
    k.line([[o + 16, 132], [o + 228, 132]], 'white', 1, .95); k.line([[o + 24, 136], [o + 228, 136]], 'steel', 1, .45);
    /* claw cycle: travel, drop, grab, lift, carry to the chute */
    const cyc = (t * .2) % 1, round = (t * .2) | 0, slot = (round * 3) % 6, from = 62 + slot * 22;
    const ease = v => v < 0 ? 0 : v > 1 ? 1 : v * v * (3 - 2 * v);
    let cx = 190 + (from - 190) * ease(cyc / .25), cy = 62;
    if (cyc > .25) cy = 62 + 30 * ease((cyc - .25) / .15);
    if (cyc > .45) cy = 92 - 32 * ease((cyc - .45) / .15);
    if (cyc > .6) cx = from + (190 - from) * ease((cyc - .6) / .25);
    const held = cyc > .42 && cyc < .9, veiled = cyc > .55;
    /* the pile, back row (dimmer) then front row */
    g0(k, .5, () => [[58, 104, -.3], [83, 97, .14], [108, 94, -.07], [133, 96, .19], [157, 95, -.17], [177, 103, .24]].forEach(([x, y, r], i) => { if (!(i === slot && cyc > .42)) tile(k, o + x, y, r + Math.sin(t + i) * .012, 21, 28, 'teal', NAMES[i % 5]); }));
    [[44, 118, .3], [69, 116, -.2], [95, 113, .1], [121, 117, -.12], [146, 113, .27], [170, 119, -.24]].forEach(([x, y, r], i) => tile(k, o + x, y, r, 22, 28, 'teal', NAMES[(i + 2) % 5], i === ((t * 1.1) | 0) % 6));
    if (held) { const c = veiled ? 'lime' : 'pink'; k.glow(o + cx, cy + 16, 27, c, .34); tile(k, o + cx, cy + 17, 0, 24, 31, c, NAMES[slot % 5], true); }
    /* claw */
    k.line([[o + cx, 46], [o + cx, cy - 10]], 'steel', 2, .9);
    glass(k, box(o + cx - 11, cy - 12, 22, 10), 'pink', .45, 1, .8); k.rect(o + cx + 5, cy - 9, 3, 3, 'lime');
    const open = held ? 0 : 3;
    for (const s of [-1, 1]) { k.line([[o + cx + s * 6, cy - 2], [o + cx + s * (16 + open), cy + 6], [o + cx + s * (17 + open), cy + 17], [o + cx + s * (12 + open), cy + 23]], 'pink', 2.2, .95); }
    k.line([[o + cx, cy - 2], [o + cx, cy + 3]], 'pink', 2);
    /* chute with what came out */
    glass(k, box(o + 186, 106, 30, 24), 'steel', .07, .75, .2); k.line([[o + 186, 112], [o + 216, 112]], 'white', 1, .7);
    k.text('[VEIL]', o + 201, 119, 'lime', 1, cyc > .88 || cyc < .2 ? 1 : .35, 'center');
    sprite(k, o + 92 + Math.sin(t * .9) * 8, 56 + Math.cos(t * 1.3) * 3, 'white', .85); sprite(k, o + 134 + Math.cos(t * .7) * 10, 66 + Math.sin(t * 1.7) * 3, 'white', .6); sprite(k, o + 170 + Math.sin(t * 1.1) * 6, 50, 'lime', .75);
    k.glow(X, 108, 74, 'teal', .09);
  }

  /* email and phone: two message bubbles typing themselves */
  function chat(k, t) {
    const o = k.W / 2 - 56; texture(k, 'violet', .13);
    const p = (t * .22) % 1;
    glass(k, box(o + 8, 8, 78, 26), 'violet', .22, .75, .62);
    for (let r = 0; r < 3; r++) { let x = o + 13; for (let i = 0; x < o + [80, 74, 50][r]; i++) { const w = 3 + (hash(r * 11 + i) * 6 | 0); if ((x - o) / 80 / 3 + r / 3 < p * 1.6) k.rect(x, 13 + r * 7, Math.min(w, o + 81 - x), 2, 'violet', 1); x += w + 2; } }
    glass(k, box(o + 34, 40, 71, 11), 'pink', .34, 1, .7); k.glow(o + 70, 46, 38, 'pink', .22);
    k.text('[EMAIL_1] [PHONE_1]'.slice(0, Math.max(0, (p * 40 - 6) | 0)), o + 37, 43, 'white', .8);
    if ((t * 2 | 0) % 2) k.rect(o + 9, 54, 2, 5, 'lime');
  }
  /* cards: a night landscape, with the card number setting as a veiled card */
  function nightCard(k, t) {
    const o = k.W / 2 - 56; texture(k, 'pink', .12);
    for (let i = 0; i < 34; i++) k.rect(hash(i + 2) * k.W | 0, hash(i + 31) * 30 | 0, 1, 1, 'white', .25 + .6 * Math.abs(Math.sin(t * 1.5 + i)));
    k.glow(o + 62, 18, 24, 'pink', .35); k.ell(o + 62, 18, 9, 9, col('white')); k.ell(o + 66, 15, 8.4, 8.4, 'rgb(34,10,18)');
    for (const [base, amp, seed, a] of [[36, 12, 1, .5], [40, 9, 4, .85]]) { const pts = []; for (let x = -4; x <= k.W + 4; x += 2) pts.push([x, base - amp * Math.max(0, Math.sin((x - o) * .075 + seed)) * (.55 + .45 * Math.sin((x - o) * .021 + seed))]); k.poly(pts.concat([[k.W, 46], [0, 46]]), col('pink', .62, .62 * a)); k.line(pts, 'pink', 1.8, 1); }
    for (let y = 47; y < 64; y += 2) { for (let x = (y % 4) ? 1 : 0; x < k.W; x += 3) k.rect(x + Math.sin(y + t * 2) * 1.5, y, 2, 1, 'pink', .34 * (1 - (y - 47) / 20)); const w = 15 - (y - 47) * .55; k.rect(o + 62 - w / 2 + Math.sin(t * 3 + y) * 1.6, y, w, 1, 'white', .85 - (y - 47) * .04); }
    const fy = 25 + Math.sin(t * 1.4) * 1.6; glass(k, [[o + 12, fy + 4], [o + 40, fy], [o + 42, fy + 17], [o + 14, fy + 21]], 'pink', .4, 1, .75); k.line([[o + 13, fy + 9], [o + 41, fy + 5]], 'white', 2, .9); k.text('****', o + 20, fy + 12, 'white', 1);
  }
  /* secrets: a tape of keys running past a reading head */
  function tape(k, t) {
    const o = k.W / 2 - 56; texture(k, 'teal', .13);
    for (let x = 4; x < k.W; x += 13) k.rect(x, 5, 2, 3, 'white', .4);
    for (const y of [11, 41]) { glass(k, box(-2, y, k.W + 4, 6), 'teal', .3, .95, .7); for (let x = -((t * 14) % 7); x < k.W; x += 7) k.rect(x, y + 2, 3, 2, [18, 8, 5], 1); }
    const head = o + 56;
    for (let i = -1; i < 6; i++) { const x = ((i * 34 - t * 14) % 170 + 170) % 170 - 20, done = x < head - 12; glass(k, box(x, 19, 28, 20), done ? 'lime' : 'teal', done ? .16 : .26, .85, .5); if (done) k.text('[***]', x + 14, 27, 'lime', 1, 1, 'center'); else icon(k, 'key', x + 6, 23, 'white', 2, .9); k.ell(x + 22, 22, 2.4, 2.4, col('teal', 1, .8)); }
    k.line([[head, 3], [head, 62]], 'white', 1, .95); k.rect(head - 2, 1, 5, 4, 'lime'); k.glow(head, 28, 20, 'white', .25);
    for (let x = 0; x < k.W; x += 2) { const h = 1 + Math.abs(Math.sin(x * .19 - t * 3) * Math.sin(x * .047)) * 7; k.rect(x, 55 - h / 2, 1, h, 'orange', .55); }
  }
  /* wallets: a thick live trace with a marker */
  function trace(k, t) {
    const o = k.W / 2 - 56; texture(k, 'orange', .12);
    const f = x => 31 + Math.sin(x * .082 + t * 1.5) * 14 * (.65 + .35 * Math.sin(x * .031 - t * .6)) + Math.sin(x * .27 + t * 3) * 2.2;
    for (let y = 6; y < 60; y += 4) k.rect(o + 40, y, 1, 2, 'white', .5);
    for (let x = 0; x < k.W; x += 4) k.rect(x, 32, 2, 1, 'white', .22);
    const echo = [], main = []; for (let x = 0; x <= k.W; x += 2) { echo.push([x, 62 - f(x + 24)]); main.push([x, f(x)]); }
    k.g.setLineDash([4, 3]); k.line(echo, 'orange', 1.6, .45); k.g.setLineDash([]);
    k.line(main, 'orange', 7, .16); k.line(main, 'orange', 3.6, 1);
    const my = f(o + 40); k.glow(o + 40, my, 12, 'lime', .6); k.rect(o + 38, my - 2, 5, 5, 'lime');
    k.text('0X8B…A72', o + 90, 7, 'white', 1, .6, 'right' === 'x' ? 'right' : 'center');
  }

  const SCENES = { machine: [machine, 224, 182], chat: [chat, 112, 90], nightcard: [nightCard, 112, 90], tape: [tape, 112, 90], trace: [trace, 112, 90] };
  for (const c of document.querySelectorAll('canvas[data-cat]')) { const [f, w, h] = SCENES[c.dataset.cat]; Pane(c, f, { w, h, glow: .26, every: 55, cell: innerWidth < 700 ? 1.7 : 1.9 }); }
})();
