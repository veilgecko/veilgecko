(function () {
  const { Scene, PAL } = window.VeilArt, $ = s => document.querySelector(s);
  const hash = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  function backdrop(k, t) {
    const W = k.W, H = k.H;
    k.sky('violet', .05, 0, t);
    for (let i = 0; i < 150; i++) k.rect(hash(i) * W | 0, hash(i + 300) * H * .62 | 0, 1, 1, i % 6 ? 'steel' : 'white', .18 + .35 * Math.abs(Math.sin(t * 1.2 + i)));
    /* moon with craters and a thin halo */
    const mx = W * .78, my = H * .18, R = Math.min(W, H) * .105; k.glow(mx, my, R * 2.2, 'violet', .17);
    k.ell(mx, my, R, R, k.grad(mx - R, my - R, mx + R, my + R, 'violet', .95, .34)); k.speck([...Array(36)].map((_, i) => [mx + Math.cos(i / 36 * 6.2832) * R, my + Math.sin(i / 36 * 6.2832) * R]), 'white', .2);
    for (let i = 0; i < 16; i++) { const a = hash(i + 4) * 6.2832, r = Math.sqrt(hash(i + 44)) * R * .82, cr = R * (.05 + .13 * hash(i + 71)); k.ell(mx + Math.cos(a) * r, my + Math.sin(a) * r, cr, cr, k.col('black', 1, .34)); k.ellLine(mx + Math.cos(a) * r, my + Math.sin(a) * r, cr, cr, 'violet', .8, .6, .2, 2.6); }
    k.ellLine(mx, my, R, R, 'violet', 1, .95); k.ellLine(mx, my, R + 5, R + 5, 'violet', .7, .25);
    /* three ranges of hills with lit ridges */
    [['violet', .52, .13, 3, .2], ['pink', .6, .09, 7, .2], ['lime', .66, .07, 11, .22]].forEach(([c, base, amp, seed, fill], n) => {
      const top = []; for (let x = -4; x <= W + 4; x += 3) top.push([x, H * base - H * amp * Math.abs(Math.sin(x * .0135 * (1 + n * .4) + seed) + .45 * Math.sin(x * .041 + seed * 2)) - Math.sin(x * .17 + seed) * 1.2]);
      const area = top.concat([[W + 4, H], [-4, H]]);
      k.poly(area, k.grad(0, H * (base - amp * 1.4), 0, H * (base + .2), c, .34, 0, .62)); k.speck(top.concat([[W + 4, H * (base + .06)], [-4, H * (base + .06)]]), c, fill, n === 2);
      k.line(top, c, 1, .85);
    });
    /* night bugs flying along dotted trails */
    for (let n = 0; n < 4; n++) { const ty = H * (.09 + n * .1), dir = n % 2 ? -1 : 1; for (let x = ((t * 4 * dir) % 6 + 6) % 6; x < W; x += 6) k.rect(x | 0, ty + Math.sin(x * .022 + n * 2) * 8 | 0, 1, 1, 'violet', .3);
      for (let b = 0; b < 3; b++) { const x = ((((b * .37 + n * .19 + t * .018 * dir * (1 + n * .2)) % 1) + 1) % 1) * W, y = ty + Math.sin(x * .022 + n * 2) * 8, flap = Math.sin(t * 13 + b + n) * 3.2;
        k.poly([[x, y], [x - 5, y - flap], [x - 3.5, y + 1.6]], k.col('pink', 1, .85)); k.poly([[x, y], [x + 5, y - flap], [x + 3.5, y + 1.6]], k.col('pink', 1, .85)); k.rect(x - .8, y - 2, 1.6, 4.4, 'white', .9); } }
    /* hanging vines with veined leaves */
    for (let v = 0; v < 10; v++) { const left = v < 5, n = v % 5, bx = W * (left ? .012 + n * .031 + hash(v) * .018 : .988 - n * .031 - hash(v) * .018), len = H * (.1 + hash(v + 7) * (.44 - n * .06));
      const sway = y => Math.sin(y * (.03 + hash(v + 2) * .03) + v * 2 + t * .7) * 4.5 * (y / len), stem = []; for (let y = 0; y <= len; y += 6) stem.push([bx + sway(y), y]); k.line(stem, 'lime', .9, .42);
      for (let y = 7, i = 0; y < len; y += 7 + hash(v * 31 + i) * 11, i++) { const side = hash(v * 17 + i) > .5 ? 1 : -1, big = 4 + hash(v * 13 + i) * 5, x = bx + sway(y);
        const tip = [x + side * big * 1.7, y + big * 1.05]; k.g.beginPath(); k.g.moveTo(x, y); k.g.quadraticCurveTo(x + side * big * 1.5, y - big * .25, tip[0], tip[1]); k.g.quadraticCurveTo(x + side * big * .2, y + big * 1.1, x, y); k.g.fillStyle = k.col('lime', 1, .2 + .2 * hash(i + v)); k.g.fill(); k.line([[x, y], tip], 'orange', .7, .38); } }
    /* fireflies */
    for (let i = 0; i < 18; i++) { const x = hash(i + 50) * W + Math.sin(t * .5 + i) * 9, y = hash(i + 80) * H * .66 + Math.cos(t * .7 + i) * 6, a = .35 + .6 * Math.abs(Math.sin(t * 2 + i * 1.7)); k.glow(x, y, 5, 'orange', .35 * a); k.rect(x, y, 1.6, 1.6, 'orange', a); }
  }
  const hero = Scene($('#scene'), { color: 'teal', backdrop, place(W, H) {
    const head = $('h1').getBoundingClientRect().top - $('#scene').getBoundingClientRect().top, space = Math.max(200, head - 6), wide = W > 700;
    const sc = wide ? Math.min(space / 150, W / 260, 3) : Math.min(space / 185, W / 190);
    return { x: W / 2 + (wide ? 4 * sc : 0), y: space / 2 + 6, s: sc, rot: wide ? 1.2 : .08 };
  }, cell: innerWidth < 700 ? 1.8 : 2.2 });
  window.VG_HERO = hero;
  document.fonts?.ready.then(() => dispatchEvent(new Event('resize')));

  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const COLORS = ['violet', 'pink', 'orange', 'blue', 'lime', 'teal'];
  let result = null, turn = 0, tab = 'veil';
  const marks = (s, cls) => esc(s).replace(/\[(?:SECRET|EMAIL|WALLET|CARD|PHONE)_\d+\]/g, m => `<mark${cls}>${m}</mark>`);
  function show() {
    const out = $('#out'); if (!result) { out.hidden = true; return; } out.hidden = false;
    if (tab === 'veil') out.innerHTML = '<b>Exactly this would be sent</b>' + marks(result.text, '');
    else {
      const tokens = [...result.map.keys()], sample = tokens.length ? 'Sure. I will use ' + tokens.join(', ') + ' in the draft.' : 'Sure, here is your draft.';
      let html = esc(sample); for (const [k, v] of result.map) html = html.replace(k, `<mark class="back">${esc(v)}</mark>`);
      out.innerHTML = '<b>Sample reply (not from an AI), restored in your browser</b>' + html;
    }
  }
  $('#go').addEventListener('click', () => {
    result = window.Shield.veil($('#in').value);
    const kinds = Object.entries(result.count);
    $('#found').innerHTML = kinds.length ? kinds.map(([k, n]) => `<span class="chip on">${k} × ${n}</span>`).join('') : '<span class="chip">Nothing matched. Check the text yourself.</span>';
    hero.paint(COLORS[turn++ % COLORS.length]); show();
  });
  $('#in').addEventListener('input', () => { result = null; show(); $('#found').textContent = 'Text changed. Press Veil it.'; });
  for (const [id, name] of [['#t-veil', 'veil'], ['#t-back', 'back']]) $(id).addEventListener('click', () => {
    tab = name; $('#t-veil').setAttribute('aria-selected', name === 'veil'); $('#t-back').setAttribute('aria-selected', name === 'back');
    if (!result) $('#go').click(); else show();
  });


  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* the five kinds, with sample values only */
  const KIND = {
    EMAIL: { name: 'Email', c: 'violet', rule: 'name@domain.tld', samples: ['veilgecko@example.com', 'billing@example.org', 'dev.team@example.net', 'j.doe+shop@example.com'] },
    PHONE: { name: 'Phone', c: 'teal', rule: '+ and a country code, (555) 123-4567, 555-123-4567 or 08…', samples: ['+1 415 555 0136', '(555) 010-4477', '0812 3456 7890', '+62 812-0000-1234'] },
    CARD: { name: 'Card number', c: 'pink', rule: '13 to 19 digits that pass the card checksum', samples: ['4242 4242 4242 4242', '5555 5555 5555 4444', '4000-0566-5566-5556', '378282246310005'] },
    SECRET: { name: 'Secret', c: 'orange', rule: 'API keys in known formats, private key blocks, 64-hex strings', samples: ['sk-sampleSAMPLEsample1234', 'ghp_sampleSAMPLEsample123456', 'AKIASAMPLESAMPLE1234', '0x' + 'ab12'.repeat(16)] },
    WALLET: { name: 'Wallet address', c: 'blue', rule: '0x followed by 40 hex characters, or bc1', samples: ['0x8ba1f109551bD432803012645Ac136ddd64DBA72', '0x000000000000000000000000000000000000dEaD', 'bc1qsamplesamplesamplesamplesample0000', '0x1111111111111111111111111111111111111111'] }
  };
  const cut = v => v.length > 22 ? v.slice(0, 10) + '…' + v.slice(-6) : v;
  const chipList = ['Email', 'Phone', 'Card number', 'API key', 'Private key', 'Wallet 0x', 'Bitcoin bc1', 'GitHub token', 'AWS key', 'Google key', 'Slack token', 'Stripe key'];
  const chips = chipList.map((n, i) => `<span style="--c:var(--${['violet', 'teal', 'pink', 'orange', 'blue', 'lime'][i % 6]})"><i></i>${n}<small>veiled</small></span>`).join('');
  $('[data-chips]').innerHTML = chips + chips;

  function pick(kind, value) {
    const k = KIND[kind]; $('#d-kind').textContent = kind; $('#d-name').textContent = k.name; $('#d-ph').textContent = '[' + kind + '_1]'; $('#d-rule').textContent = k.rule; $('#d-in').value = value; test();
  }
  function test() {
    const v = $('#d-in').value, r = window.Shield.veil(v);
    $('#d-out').textContent = r.text || '…'; $('#d-before').textContent = cut(v) || '…'; $('#d-after').textContent = cut(r.text) || '…';
    $('#d-note').textContent = r.map.size ? 'Veiled in your browser. Nothing was sent.' : 'Nothing matched, so this text would be sent as it is.';
  }
  $('#d-in').addEventListener('input', test);
  function rows(filter) {
    const all = Object.entries(KIND).flatMap(([key, k]) => k.samples.map((v, i) => ({ key, k, v, i }))).filter(x => filter === 'ALL' || x.key === filter);
    const mixed = filter === 'ALL' ? all.sort((a, b) => a.i - b.i) : all, n = filter === 'ALL' ? 3 : 1, per = Math.ceil(mixed.length / n);
    $('#rows').innerHTML = Array.from({ length: n }, (_, r) => {
      let set = mixed.slice(r * per, (r + 1) * per); while (set.length < 7) set = set.concat(set);
      const html = set.map(x => `<button class="mc" data-k="${x.key}" data-v="${esc(x.v)}" style="--c:var(--${x.k.c})"><span><i></i>${x.k.name}<em>veiled</em></span><b>[${x.key}_${x.i + 1}]</b><s>${esc(cut(x.v))}</s></button>`).join('');
      return `<div class="mrow${r % 2 ? ' rev' : ''}"><div class="mq-in" style="animation-duration:${44 + r * 9}s">${html}${html}</div></div>`;
    }).join('');
  }
  $('#rows').addEventListener('click', e => { const b = e.target.closest('.mc'); if (!b) return; pick(b.dataset.k, b.dataset.v); $('.detail').scrollIntoView({ block: 'center', behavior: 'smooth' }); });
  const choose = (box, btn) => { for (const b of box.querySelectorAll('button')) b.setAttribute('aria-selected', String(b === btn)); };
  $('#filters').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; choose($('#filters'), b); rows(b.dataset.f); if (b.dataset.f !== 'ALL') pick(b.dataset.f, KIND[b.dataset.f].samples[0]); });
  rows('ALL'); pick('EMAIL', KIND.EMAIL.samples[0]);

  /* app showcase */
  const order = ['verify', 'chat', 'record']; let front = 1, hold = 0;
  function showAt(i) {
    front = (i + 3) % 3;
    for (const f of $('#show').children) { const d = (order.indexOf(f.dataset.k) - front + 3) % 3; f.className = d === 0 ? 'on' : d === 1 ? 'right' : 'left'; }
    choose($('#showtabs'), $(`#showtabs [data-k="${order[front]}"]`));
  }
  $('#showtabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { hold = Date.now() + 15000; showAt(order.indexOf(b.dataset.k)); } });
  $('#show').addEventListener('click', e => { const f = e.target.closest('figure'); if (f) { hold = Date.now() + 15000; showAt(order.indexOf(f.dataset.k)); } });
  showAt(1); if (!still) setInterval(() => { if (Date.now() > hold) showAt(front + 1); }, 5000);

  /* plans */
  const TIERS = { free: [5, 'none'], holder: [40, '1M'], pro: [150, '5M'] };
  $('#tiers').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; choose($('#tiers'), b); const [d, h] = TIERS[b.dataset.t]; $('#b-day').textContent = d; $('#b-week').textContent = d * 7; $('#b-x').textContent = d / 5 + '×'; $('#b-hold').textContent = h; });
  const lis = [...document.querySelectorAll('.steps li')]; let li = 0; if (!still) setInterval(() => { lis[li].classList.remove('on'); li = (li + 1) % 3; lis[li].classList.add('on'); }, 2600);

  /* the gate steps */
  let step = 0, playing = !still; window.VG_STEP = 0;
  const setStep = n => { step = n; window.VG_STEP = n; choose($('#steps'), $(`#steps [data-s="${n}"]`)); $('#auto').setAttribute('aria-selected', 'false'); };
  $('#steps').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'auto') { playing = !playing; b.textContent = playing ? '❚❚ Pause' : '▶ Play'; return; } playing = false; $('#auto').textContent = '▶ Play'; setStep(+b.dataset.s); });
  setInterval(() => { if (playing) setStep((step + 1) % 4); }, 2800);

  for (const p of document.querySelectorAll('#api pre')) p.textContent = p.textContent.replace('https://THIS-SITE', location.origin);

  /* live figures */
  const clock = () => { const s = 86400 - (Math.floor(Date.now() / 1000) % 86400); $('#reset').textContent = [s / 3600, (s % 3600) / 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':'); };
  clock(); setInterval(clock, 1000);
  window.VG.api('/api/stats').then(s => { $('#live-asks').textContent = s.asksToday; }).catch(() => {});
})();
