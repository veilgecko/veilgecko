(function () {
  if (location.hostname === 'veilgecko.pages.dev') location.replace('https://veilgecko.xyz' + location.pathname + location.search + location.hash);
  const cfg = window.VG_CONFIG || {}, ca = /^0x[0-9a-fA-F]{40}$/.test(cfg.contractAddress || '') ? cfg.contractAddress : '';
  for (const el of document.querySelectorAll('[data-ca]')) {
    if (!ca) continue;
    el.textContent = 'CA ' + ca.slice(0, 6) + '…' + ca.slice(-4) + ' · copy'; el.removeAttribute('aria-disabled'); el.style.cursor = 'pointer'; el.title = ca;
    el.addEventListener('click', () => navigator.clipboard.writeText(ca).then(() => { el.textContent = 'CA copied'; }));
  }
  for (const el of document.querySelectorAll('[data-pons]')) { if (ca) { el.href = 'https://ponsfamily.com/launchpad/' + ca; el.hidden = false; } }
  for (const el of document.querySelectorAll('[data-x]')) { if (cfg.x) { el.href = cfg.x; el.hidden = false; } }
  for (const el of document.querySelectorAll('[data-tg]')) { if (cfg.telegram) { el.href = cfg.telegram; el.hidden = false; } }
  if (ca) { for (const el of document.querySelectorAll('[data-pre]')) el.hidden = true; for (const el of document.querySelectorAll('[data-live]')) el.hidden = false; }
  window.VG = {
    ca, cfg,
    esc: s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
    async api(path, body, token) {
      const r = await fetch(path, { method: body ? 'POST' : 'GET', headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
      let j = null; try { j = await r.json(); } catch (e) {}
      if (!r.ok || !j) { const err = new Error(j?.error?.message || 'The server did not answer (HTTP ' + r.status + ').'); err.status = r.status; err.code = j?.error?.code; throw err; }
      return j;
    }
  };
})();
