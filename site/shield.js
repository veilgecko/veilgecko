/* Veilgecko Shield: runs entirely in the browser. It makes no network request. */
(function (root) {
  const luhn = d => { let s = 0, x = false; for (let i = d.length - 1; i >= 0; i--) { let n = +d[i]; if (x) { n *= 2; if (n > 9) n -= 9; } s += n; x = !x; } return s % 10 === 0; };
  const RULES = [
    ['SECRET', /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g],
    ['SECRET', /\b(?:sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{30,}|xox[abprs]-[A-Za-z0-9-]{10,}|(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,})/g],
    ['SECRET', /\b(?:0x)?[0-9a-fA-F]{64}\b/g],
    ['EMAIL', /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g],
    ['WALLET', /\b0x[0-9a-fA-F]{40}\b|\bbc1[a-z0-9]{25,60}\b/g],
    ['CARD', /\b\d(?:[ -]?\d){12,18}\b/g, m => { const d = m.replace(/\D/g, ''); return /^[2-6]/.test(d) && luhn(d); }],
    ['PHONE', /\+\d(?:[ .()-]{0,2}\d){7,14}\b|\(\d{3}\) ?\d{3}-\d{4}\b|\b\d{3}-\d{3}-\d{4}\b|\b08\d(?:[ -]?\d){7,11}\b/g]
  ];
  function veil(text) {
    const map = new Map(), count = {}, seen = {};
    let out = String(text);
    for (const [kind, re, ok] of RULES) {
      out = out.replace(re, m => {
        if (ok && !ok(m)) return m;
        const key = kind + '|' + m;
        if (!seen[key]) { count[kind] = (count[kind] || 0) + 1; seen[key] = '[' + kind + '_' + count[kind] + ']'; map.set(seen[key], m); }
        return seen[key];
      });
    }
    return { text: out, map, count };
  }
  const unveil = (text, map) => String(text).replace(/\[(?:SECRET|EMAIL|WALLET|CARD|PHONE)_\d+\]/g, t => map.has(t) ? map.get(t) : t);
  root.Shield = { veil, unveil };
})(typeof window !== 'undefined' ? window : globalThis);
